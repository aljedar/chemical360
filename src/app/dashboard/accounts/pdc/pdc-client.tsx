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
  const router = useRouter()

  const handleClear = async (type: "RECEIPT" | "PAYMENT", id: string) => {
    if (!bankAccounts || bankAccounts.length === 0) {
      toast.error("No bank accounts found to clear the cheque into.");
      return;
    }
    
    // In a real app, you'd show a modal to select WHICH bank account the cheque cleared into.
    // We'll use the first available Bank account for simplicity.
    const selectedBankId = bankAccounts[0].id;

    try {
      setIsSubmitting(true)
      await clearPDC(type, id, selectedBankId)
      toast.success("Cheque cleared successfully")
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
      await bouncePDC(type, id)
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
                      <TableCell className="text-slate-900 font-medium">
                        {row.invoice?.jobOrder?.quotation?.enquiry?.client?.name || "Unknown Client"}
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{row.invoice?.invoiceNumber}</div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-slate-900">{row.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                      <TableCell className="text-center">{renderStatus(row.chequeStatus)}</TableCell>
                      <TableCell className="text-right">
                        {(row.chequeStatus !== 'CLEARED' && row.chequeStatus !== 'BOUNCED') && (
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="outline" className="h-7 text-xs border-emerald-200 text-emerald-600 hover:bg-emerald-50" onClick={() => handleClear("RECEIPT", row.id)} disabled={isSubmitting}>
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
                      <TableCell className="text-slate-900 font-medium">
                        {row.bill?.vendorName || "Unknown Vendor"}
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{row.bill?.billNumber}</div>
                      </TableCell>
                      <TableCell className="text-right font-mono font-bold text-slate-900">{row.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</TableCell>
                      <TableCell className="text-center">{renderStatus(row.chequeStatus)}</TableCell>
                      <TableCell className="text-right">
                        {(row.chequeStatus !== 'CLEARED' && row.chequeStatus !== 'BOUNCED') && (
                          <div className="flex items-center justify-end gap-2">
                            <Button size="sm" variant="outline" className="h-7 text-xs border-emerald-200 text-emerald-600 hover:bg-emerald-50" onClick={() => handleClear("PAYMENT", row.id)} disabled={isSubmitting}>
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

    </div>
  )
}
