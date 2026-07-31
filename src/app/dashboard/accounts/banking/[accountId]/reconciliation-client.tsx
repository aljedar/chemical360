"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import * as React from "react"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { CheckCircle2, Circle } from "lucide-react"
import { reconcileLines } from "@/app/actions/banking"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

type JournalLineWithEntry = {
  id: string;
  debit: number;
  credit: number;
  description: string | null;
  isReconciled: boolean;
  journalEntry: {
    date: Date;
    reference: string | null;
    description: string;
    paymentReceipt?: {
      reference: string | null;
      dueDate: Date | null;
      invoice?: { clientName: string | null } | null;
    } | null;
    vendorPayment?: {
      reference: string | null;
      dueDate: Date | null;
      bill?: { vendorName: string } | null;
    } | null;
  };
}

export function ReconciliationClient({ 
  accountId, 
  initialUnreconciled, 
  initialReconciled,
  allBankAccounts = []
}: { 
  accountId: string, 
  initialUnreconciled: JournalLineWithEntry[],
  initialReconciled: JournalLineWithEntry[],
  allBankAccounts?: { id: string; name: string; accountNumber: string }[]
}) {
  const [targetBanks, setTargetBanks] = React.useState<Record<string, string>>({})
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set())
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const router = useRouter()

  const toggleSelection = (id: string) => {
    const next = new Set(selectedIds)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelectedIds(next)
  }

  const toggleAll = () => {
    if (selectedIds.size === initialUnreconciled.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(initialUnreconciled.map(l => l.id)))
    }
  }

  const handleReconcile = async () => {
    if (selectedIds.size === 0) return;
    try {
      setIsSubmitting(true)
      await reconcileLines(Array.from(selectedIds))
      toast.success(`${selectedIds.size} transactions reconciled successfully`)
      setSelectedIds(new Set())
      router.refresh()
    } catch (error) {
      toast.error("Failed to reconcile transactions")
    } finally {
      setIsSubmitting(false)
    }
  }

  const selectedDebit = initialUnreconciled.filter(l => selectedIds.has(l.id)).reduce((acc, curr) => acc + curr.debit, 0)
  const selectedCredit = initialUnreconciled.filter(l => selectedIds.has(l.id)).reduce((acc, curr) => acc + curr.credit, 0)
  const selectedNet = selectedDebit - selectedCredit

  return (
    <div className="space-y-6">
      
      {/* Unreconciled Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div>
            <h3 className="font-black text-slate-900 tracking-tight flex items-center gap-2">
              <Circle className="h-4 w-4 text-amber-500" /> 
              Unreconciled Transactions ({initialUnreconciled.length})
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-1">Select the transactions that match your bank statement</p>
          </div>
          <div className="flex items-center gap-4">
            {selectedIds.size > 0 && (
              <div className="flex items-center gap-4 mr-4 text-sm font-medium">
                <span className="text-slate-500">Selected Net:</span>
                <span className={`font-mono font-bold ${selectedNet >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
                  {selectedNet >= 0 ? '+' : '-'}{Math.abs(selectedNet).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
            <Button 
              onClick={handleReconcile}
              disabled={selectedIds.size === 0 || isSubmitting}
              className="bg-[#17686F] hover:bg-[#125358] text-white rounded-xl font-bold uppercase tracking-widest text-[10px]"
            >
              Reconcile Selected ({selectedIds.size})
            </Button>
          </div>
        </div>
        
        <div className="p-4">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="w-[50px]">
                  <Checkbox 
                    checked={selectedIds.size === initialUnreconciled.length && initialUnreconciled.length > 0} 
                    onCheckedChange={toggleAll}
                    className="border-slate-300 shadow-sm h-5 w-5 data-[state=checked]:bg-[#17686F] data-[state=checked]:border-[#17686F]"
                  />
                </TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Date</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Reference</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Description</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Target Bank / Account</TableHead>
                <TableHead className="text-right font-black text-emerald-600 uppercase tracking-widest text-[10px]">In (Debit)</TableHead>
                <TableHead className="text-right font-black text-red-600 uppercase tracking-widest text-[10px]">Out (Credit)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialUnreconciled.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center py-10 text-slate-400 font-medium">All caught up! No unreconciled transactions.</TableCell>
                </TableRow>
              ) : (
                initialUnreconciled.map((row) => (
                  <TableRow key={row.id} className="cursor-pointer hover:bg-slate-50" onClick={() => toggleSelection(row.id)}>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Checkbox 
                        checked={selectedIds.has(row.id)} 
                        onCheckedChange={() => toggleSelection(row.id)}
                        className="border-slate-300 shadow-sm h-5 w-5 data-[state=checked]:bg-[#17686F] data-[state=checked]:border-[#17686F]"
                      />
                    </TableCell>
                    <TableCell className="text-slate-600 font-medium">{format(new Date(row.journalEntry.date), "MMM d, yyyy")}</TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">{row.journalEntry.reference || "-"}</TableCell>
                    <TableCell className="text-slate-900 font-medium">
                      <div>{row.description || row.journalEntry.description}</div>
                      {(row.journalEntry.paymentReceipt?.dueDate || row.journalEntry.paymentReceipt?.reference) && (
                        <div className="text-[10px] text-slate-500 font-normal mt-1 border border-slate-200 bg-white rounded-md px-2 py-1 inline-block">
                          <span className="font-bold text-slate-700">Cheque/Ref:</span> {row.journalEntry.paymentReceipt.reference || "N/A"} 
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">PDC Date:</span> {row.journalEntry.paymentReceipt.dueDate ? format(new Date(row.journalEntry.paymentReceipt.dueDate), "MMM d, yyyy") : "N/A"}
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">Client:</span> {row.journalEntry.paymentReceipt.invoice?.clientName || (row as any).resolvedContactName}
                        </div>
                      )}
                      {(row.journalEntry.vendorPayment?.dueDate || row.journalEntry.vendorPayment?.reference) && (
                        <div className="text-[10px] text-slate-500 font-normal mt-1 border border-slate-200 bg-white rounded-md px-2 py-1 inline-block">
                          <span className="font-bold text-slate-700">Cheque/Ref:</span> {row.journalEntry.vendorPayment.reference || "N/A"} 
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">PDC Date:</span> {row.journalEntry.vendorPayment.dueDate ? format(new Date(row.journalEntry.vendorPayment.dueDate), "MMM d, yyyy") : "N/A"}
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">Vendor:</span> {row.journalEntry.vendorPayment.bill?.vendorName || (row as any).resolvedContactName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Select 
                        value={targetBanks[row.id] || accountId} 
                        onValueChange={(val) => setTargetBanks(prev => ({ ...prev, [row.id]: val }))}
                      >
                        <SelectTrigger className="h-8 w-44 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-900 shadow-sm focus:ring-1 focus:ring-[#17686F]">
                          <SelectValue placeholder="Select Bank Account..." />
                        </SelectTrigger>
                        <SelectContent>
                          {allBankAccounts.map((b) => (
                            <SelectItem key={b.id} value={b.id} className="text-[11px] font-bold">
                              {b.name} ({b.accountNumber})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-emerald-600">{row.debit > 0 ? row.debit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                    <TableCell className="text-right font-mono font-bold text-red-500">{row.credit > 0 ? row.credit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Reconciled Section */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden opacity-75 hover:opacity-100 transition-opacity">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-black text-slate-900 tracking-tight flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> 
              Recently Reconciled
            </h3>
          </div>
        </div>
        <div className="p-4">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-black text-slate-400 uppercase tracking-widest text-[10px]">Status</TableHead>
                <TableHead className="font-black text-slate-400 uppercase tracking-widest text-[10px]">Date</TableHead>
                <TableHead className="font-black text-slate-400 uppercase tracking-widest text-[10px]">Reference</TableHead>
                <TableHead className="font-black text-slate-400 uppercase tracking-widest text-[10px]">Description</TableHead>
                <TableHead className="text-right font-black text-slate-400 uppercase tracking-widest text-[10px]">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialReconciled.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-6 text-slate-400 font-medium text-sm">No recently reconciled transactions.</TableCell>
                </TableRow>
              ) : (
                initialReconciled.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 text-[9px] uppercase tracking-wider font-bold">
                        Reconciled
                      </Badge>
                    </TableCell>
                    <TableCell className="text-slate-500 text-sm">{format(new Date(row.journalEntry.date), "MMM d, yyyy")}</TableCell>
                    <TableCell className="font-mono text-xs text-slate-400">{row.journalEntry.reference || "-"}</TableCell>
                    <TableCell className="text-slate-600 text-sm">
                      <div>{row.description || row.journalEntry.description}</div>
                      {(row.journalEntry.paymentReceipt?.dueDate || row.journalEntry.paymentReceipt?.reference) && (
                        <div className="text-[10px] text-slate-500 font-normal mt-1 border border-slate-200 bg-white rounded-md px-2 py-1 inline-block">
                          <span className="font-bold text-slate-700">Cheque/Ref:</span> {row.journalEntry.paymentReceipt.reference || "N/A"} 
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">PDC Date:</span> {row.journalEntry.paymentReceipt.dueDate ? format(new Date(row.journalEntry.paymentReceipt.dueDate), "MMM d, yyyy") : "N/A"}
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">Client:</span> {row.journalEntry.paymentReceipt.invoice?.clientName || (row as any).resolvedContactName}
                        </div>
                      )}
                      {(row.journalEntry.vendorPayment?.dueDate || row.journalEntry.vendorPayment?.reference) && (
                        <div className="text-[10px] text-slate-500 font-normal mt-1 border border-slate-200 bg-white rounded-md px-2 py-1 inline-block">
                          <span className="font-bold text-slate-700">Cheque/Ref:</span> {row.journalEntry.vendorPayment.reference || "N/A"} 
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">PDC Date:</span> {row.journalEntry.vendorPayment.dueDate ? format(new Date(row.journalEntry.vendorPayment.dueDate), "MMM d, yyyy") : "N/A"}
                          <span className="mx-2 text-slate-300">|</span> 
                          <span className="font-bold text-slate-700">Vendor:</span> {row.journalEntry.vendorPayment.bill?.vendorName || (row as any).resolvedContactName}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-slate-600">
                      {row.debit > 0 ? 
                        <span className="text-emerald-600">+{row.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span> : 
                        <span className="text-red-500">-{row.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      }
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

    </div>
  )
}
