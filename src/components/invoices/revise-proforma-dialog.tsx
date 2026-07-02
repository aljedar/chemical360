"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Copy, FileEdit, CalendarIcon } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { reviseProformaInvoice } from "@/app/actions/invoice"

export function ReviseProformaDialog({ invoice, customTrigger }: { 
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoice: any
  customTrigger?: React.ReactNode 
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [date, setDate] = useState<Date | undefined>(invoice.dueDate ? new Date(invoice.dueDate) : undefined)
  const [paymentTerms, setPaymentTerms] = useState(invoice.paymentTerms || "")
  const [deliveryTerms, setDeliveryTerms] = useState(invoice.deliveryTerms || "")
  const [remarks, setRemarks] = useState(invoice.remarks || "")

  async function onSubmit() {
    try {
      setIsSubmitting(true)
      const newInvoice = await reviseProformaInvoice(invoice.id, {
        dueDate: date,
        paymentTerms,
        deliveryTerms,
        remarks
      })
      toast.success("Proforma Invoice revised successfully")
      setOpen(false)
      router.push(`/dashboard/invoices/${newInvoice.id}`)
    } catch (e: any) {
      toast.error(e.message || "Failed to revise Proforma Invoice")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button variant="outline" size="sm" className="gap-2">
            <FileEdit className="h-4 w-4" /> Revise Proforma
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white/95 backdrop-blur-xl border-slate-200">
        <DialogHeader>
          <DialogTitle className="text-xl font-black uppercase tracking-tight">Revise Proforma Invoice</DialogTitle>
          <div className="text-sm text-slate-500">
            Create a new revision based on <span className="font-bold">{invoice.invoiceNumber} REV{invoice.revision || 0}</span>.
          </div>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-6 py-4">
          <div className="col-span-2 md:col-span-1 space-y-2">
            <Label className="text-xs font-bold uppercase text-slate-500">New Due Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant={"outline"}
                  className={cn("w-full justify-start text-left font-normal bg-slate-50", !date && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : <span>Pick a date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
              </PopoverContent>
            </Popover>
          </div>

          <div className="col-span-2 space-y-2">
            <Label className="text-xs font-bold uppercase text-slate-500">Payment Terms</Label>
            <Textarea 
              className="bg-slate-50 font-medium text-sm border-slate-200" 
              rows={3}
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value)}
              placeholder="e.g. 50% advance, 50% on delivery"
            />
          </div>

          <div className="col-span-2 space-y-2">
            <Label className="text-xs font-bold uppercase text-slate-500">Delivery Terms</Label>
            <Textarea 
              className="bg-slate-50 font-medium text-sm border-slate-200" 
              rows={2}
              value={deliveryTerms}
              onChange={(e) => setDeliveryTerms(e.target.value)}
              placeholder="e.g. EXW Jedar Factory"
            />
          </div>

          <div className="col-span-2 space-y-2">
            <Label className="text-xs font-bold uppercase text-slate-500">Remarks</Label>
            <Textarea 
              className="bg-slate-50 font-medium text-sm border-slate-200" 
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Any additional remarks..."
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-4">
          <Button variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>Cancel</Button>
          <Button 
            className="bg-[#17686F] hover:bg-[#134645] text-white gap-2 shadow-lg" 
            onClick={onSubmit} 
            disabled={isSubmitting}
          >
            <Copy className="h-4 w-4" /> 
            {isSubmitting ? "Revising..." : `Create Revision ${invoice.revision ? invoice.revision + 1 : 1}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
