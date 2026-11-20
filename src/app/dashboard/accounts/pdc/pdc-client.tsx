"use client"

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
import { CheckCircle2, XCircle, Clock } from "lucide-react"
import { clearPDC, bouncePDC } from "@/app/actions/pdc"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"

export function PdcClient({ 
  initialReceipts, 
  initialPayments, 
  bankAccounts 
}: { 
  initialReceipts: any[],
  initialPayments: any[],
  bankAccounts: any[]
}) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [clearDialogOpen, setClearDialogOpen] = React.useState(false)
  const [selectedCheque, setSelectedCheque] = React.useState<{ type: "RECEIPT" | "PAYMENT", id: string, amount: number, ref: string } | null>(null)
  const [chosenBankId, setChosenBankId] = React.useState<string>("")
  const [clearanceDate, setClearanceDate] = React.useState<string>("")
  const router = useRouter()

  React.useEffect(() => {
    if (bankAccounts && bankAccounts.length > 0 && !chosenBankId) {
      // Default to NBQ bank if available, else first bank account
      const nbq = bankAccounts.find(b => b.name.toLowerCase().includes("nbq"))
      setChosenBankId(nbq ? nbq.id : bankAccounts[0].id)
    }
  }, [bankAccounts, chosenBankId])

  const openClearModal = (type: "RECEIPT" | "PAYMENT", row: any) => {
    setSelectedCheque({
      type,
      id: row.id,
      amount: row.amount,
      ref: row.reference || row.receiptNumber || row.paymentNumber || "-"
    })
    // Pre-fill clearance date with cheque dueDate or date
    const rawDate = row.dueDate || row.date
    if (rawDate) {
      const d = new Date(rawDate)
      setClearanceDate(!isNaN(d.getTime()) ? d.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10))
    } else {
      setClearanceDate(new Date().toISOString().slice(0, 10))
    }
    setClearDialogOpen(true)
  }

  const confirmClearPDC = async () => {
    if (!selectedCheque || !chosenBankId) {
      toast.error("Please select a target Bank Account.")
      return
    }
    if (!clearanceDate) {
      toast.error("Please specify the Bank Clearance Date.")
      return
    }

    try {
      setIsSubmitting(true)
      const res = await clearPDC(selectedCheque.type, selectedCheque.id, chosenBankId, clearanceDate)
      if (!res.success) {
        toast.error(res.error || "Failed to clear cheque")
        return
      }
      toast.success("Cheque cleared into selected bank account successfully!")
      setClearDialogOpen(false)
      setSelectedCheque(null)
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to clear cheque")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleBounce = async (type: "RECEIPT" | "PAYMENT", id: string) => {
    try {
      setIsSubmitting(true)
      const res = await bouncePDC(type, id)
      if (!res.success) {
        toast.error(res.error || "Failed to bounce cheque")
        return
      }
      toast.success("Cheque marked as bounced")
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to bounce cheque")
    } finally {
      setIsSubmitting(false)
    }
  }

  const renderStatus = (status: string) => {
    switch(status) {
      case 'CLEARED': return <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200">Cleared</Badge>;
      case 'BOUNCED': return <Badge variant="outline" className="bg-red-50 text-red-600 border-red-200">Bounced</Badge>;
      default: return <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200">Pending</Badge>;
    }
  }

  return (
    <div className="space-y-8">
      
      {/* PDC Received */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50">
          <h3 className="font-black text-slate-900 tracking-tight flex items-center gap-2">
            PDC Received (From Customers)
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-medium">Cheques awaiting deposit clearance into your bank account.</p>
        </div>
        <div className="p-4">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Due Date</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Reference</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Client / Invoice</TableHead>
                <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Amount (AED)</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px] text-center">Status</TableHead>
                <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialReceipts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-slate-400 font-medium">No PDC Receipts found.</TableCell>
                </TableRow>
              ) : (
                initialReceipts.map((row) => {
                  const isOverdue = row.chequeStatus !== 'CLEARED' && new Date(row.dueDate || row.date) < new Date() && row.chequeStatus !== 'BOUNCED';
                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${isOverdue ? 'text-red-600' : 'text-slate-600'}`}>
                            {format(new Date(row.dueDate || row.date), "MMM d, yyyy")}
                          </span>
                          {isOverdue && <Clock className="h-3 w-3 text-red-500" />}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">{row.reference || "-"}</TableCell>
                      <TableCell className="font-medium text-slate-700">
                        {(row as any).resolvedContactName}
                        <div className="text-xs text-slate-400 font-normal mt-0.5">{row.invoice?.invoiceNumber || "-"}</div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-slate-900">{row.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                      <TableCell className="text-center">{renderStatus(row.chequeStatus)}</TableCell>
                      <TableCell className="text-right">
                        {(row.chequeStatus !== 'CLEARED' && row.chequeStatus !== 'BOUNCED') && (
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="outline" className="h-7 text-xs border-emerald-200 text-emerald-600 hover:bg-emerald-50" onClick={() => openClearModal("RECEIPT", row)} disabled={isSubmitting}>
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Clear
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs border-red-200 text-red-600 hover:bg-red-50" onClick={() => handleBounce("RECEIPT", row.id)} disabled={isSubmitting}>
                              <XCircle className="h-3 w-3 mr-1" /> Bounce
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* PDC Issued */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50">
          <h3 className="font-black text-slate-900 tracking-tight flex items-center gap-2">
            PDC Issued (To Vendors)
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-medium">Cheques issued to suppliers waiting to be cashed.</p>
        </div>
        <div className="p-4">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Due Date</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Reference</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Vendor / Bill</TableHead>
                <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Amount (AED)</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px] text-center">Status</TableHead>
                <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialPayments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-slate-400 font-medium">No PDC Issued found.</TableCell>
                </TableRow>
              ) : (
                initialPayments.map((row) => {
                  const isOverdue = row.chequeStatus !== 'CLEARED' && new Date(row.dueDate || row.date) < new Date() && row.chequeStatus !== 'BOUNCED';
                  return (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={`font-medium ${isOverdue ? 'text-red-600' : 'text-slate-600'}`}>
                            {format(new Date(row.dueDate || row.date), "MMM d, yyyy")}
                          </span>
                          {isOverdue && <Clock className="h-3 w-3 text-red-500" />}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">{row.reference || "-"}</TableCell>
                      <TableCell className="font-medium text-slate-700">
                        {(row as any).resolvedContactName}
                        <div className="text-xs text-slate-400 font-normal mt-0.5">{row.bill?.billNumber || "-"}</div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-slate-900">{row.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                      <TableCell className="text-center">{renderStatus(row.chequeStatus)}</TableCell>
                      <TableCell className="text-right">
                        {(row.chequeStatus !== 'CLEARED' && row.chequeStatus !== 'BOUNCED') && (
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="outline" className="h-7 text-xs border-emerald-200 text-emerald-600 hover:bg-emerald-50" onClick={() => openClearModal("PAYMENT", row)} disabled={isSubmitting}>
                              <CheckCircle2 className="h-3 w-3 mr-1" /> Clear
                            </Button>
                            <Button size="sm" variant="outline" className="h-7 text-xs border-red-200 text-red-600 hover:bg-red-50" onClick={() => handleBounce("PAYMENT", row.id)} disabled={isSubmitting}>
                              <XCircle className="h-3 w-3 mr-1" /> Bounce
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
      {/* BANK SELECTION MODAL FOR CHEQUE CLEARANCE */}
      <Dialog open={clearDialogOpen} onOpenChange={setClearDialogOpen}>
        <DialogContent className="max-w-md bg-white rounded-3xl p-6 shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 tracking-tight">
              Select Bank Account for Cheque Deposit / Clearance
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-3">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 font-mono text-xs text-slate-700">
              <div>Cheque Reference: <span className="font-bold text-slate-900">{selectedCheque?.ref}</span></div>
              <div>Amount: <span className="font-bold text-emerald-600">AED {selectedCheque?.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
            </div>

            <div>
              <label className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 block">
                Target Bank / Clearing Account
              </label>
              <Select value={chosenBankId} onValueChange={setChosenBankId}>
                <SelectTrigger className="w-full h-12 rounded-2xl bg-white border border-slate-200 text-slate-900 font-bold text-xs">
                  <SelectValue placeholder="Select Bank Account..." />
                </SelectTrigger>
                <SelectContent>
                  {bankAccounts.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} ({b.accountNumber})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2 block">
                Bank Statement Clearance Date
              </label>
              <Input
                type="date"
                value={clearanceDate}
                onChange={(e) => setClearanceDate(e.target.value)}
                className="w-full h-12 rounded-2xl bg-white border border-slate-200 text-slate-900 font-bold text-xs px-4"
                required
              />
              <p className="text-[10px] text-slate-400 mt-1 font-medium">
                The exact date this cheque was deposited and cleared on your official bank statement.
              </p>
            </div>
          </div>
          <DialogFooter className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setClearDialogOpen(false)} className="rounded-xl font-bold">
              Cancel
            </Button>
            <Button type="button" onClick={confirmClearPDC} disabled={isSubmitting} className="rounded-xl bg-[#17686F] hover:bg-[#07292A] text-white font-bold px-6">
              Confirm & Deposit
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}