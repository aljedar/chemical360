"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Copy, FileEdit, CalendarIcon, Plus } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { reviseProformaInvoice } from "@/app/actions/invoice"

export function ReviseProformaDialog({ invoice, admins = [], customTrigger }: { invoice: any, admins?: any[], customTrigger?: React.ReactNode }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [date, setDate] = useState<Date | undefined>(invoice.dueDate ? new Date(invoice.dueDate) : undefined)
  const [paymentTerms, setPaymentTerms] = useState(invoice.paymentTerms || "")
  const [deliveryTerms, setDeliveryTerms] = useState(invoice.deliveryTerms || "")
  const [remarks, setRemarks] = useState(invoice.remarks || "")
  
  const [authorizedByUserId, setAuthorizedByUserId] = useState(() => {
    if (invoice.authorizedByName) {
      const match = admins.find((a: any) => a.name === invoice.authorizedByName)
      if (match) return match.id
    }
    return ""
  })
  const selectedAdmin = admins.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || invoice.authorizedByName || ""
  const signatureImage = authorizedByUserId ? `/signatures/${authorizedByUserId}.png` : (invoice.authorizedBySignature || null)
  const inputStyle = "h-12 rounded-xl border-slate-100 font-bold text-sm bg-slate-50/50"

  async function onSubmit() {
    try {
      setIsSubmitting(true)
      const result: any = await reviseProformaInvoice(invoice.id, {
        dueDate: date,
        paymentTerms,
        deliveryTerms,
        remarks,
        authorizedByName: authorizedName,
        authorizedBySignature: signatureImage || undefined
      })
      toast.success("Proforma Invoice revised successfully")
      setOpen(false)
      router.push(`/dashboard/invoices/${result.id}`)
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
      <DialogContent className="max-w-2xl bg-white border-0 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
        {/* HEADER */}
        <div className="bg-[#17686F] p-8 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <FileEdit className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black uppercase tracking-tight">
                {invoice.status === "DRAFT" || invoice.status === "NOT SIGNED" ? `Edit Draft ${invoice.type === 'TAX' ? 'Tax' : 'Proforma'} Invoice` : `Revise ${invoice.type === 'TAX' ? 'Tax' : 'Proforma'} Invoice`}
              </DialogTitle>
              <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1">
                {invoice.status === "DRAFT" || invoice.status === "NOT SIGNED" ? "Update details in-place" : `Create a new revision based on ${invoice.invoiceNumber}`}
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 space-y-8">
          <div className="grid grid-cols-2 gap-6">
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
            <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Remarks</Label>
            <Textarea 
              className="bg-slate-50 font-bold text-sm border-slate-100 rounded-xl p-4" 
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Any additional remarks..."
            />
          </div>

          <div className="col-span-2 grid grid-cols-2 gap-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Authorized Person</Label>
              <Select value={authorizedByUserId} onValueChange={setAuthorizedByUserId}>
                <SelectTrigger className="rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                  <SelectValue placeholder="SELECT AUTHORIZED PERSON..." />
                </SelectTrigger>
                <SelectContent>
                  {admins && admins.length > 0 && (
                    <SelectGroup>
                      <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                      {admins.map((u: any) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name || u.email}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Signature Upload</Label>
              <div className="h-12 w-full bg-slate-50/50 rounded-xl border border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative transition-colors">
                 {signatureImage ? (
                   <img src={signatureImage} alt="Signature" className="h-full w-auto object-contain mix-blend-multiply" />
                 ) : (
                   <div className="flex items-center gap-2 text-slate-400 opacity-60">
                     <Plus className="h-4 w-4 text-[#17686F]" />
                     <span className="text-[10px] font-black uppercase tracking-widest">Select an approver</span>
                   </div>
                 )}
              </div>
            </div>
          </div>
        </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting} className="h-12 flex-1 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400">Cancel</Button>
          <Button 
            className="h-12 flex-1 rounded-xl bg-[#1D3534] text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-[#1D3534]/20 border-0" 
            onClick={onSubmit} 
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : (
              <><Copy className="h-4 w-4 mr-2" /> {(invoice.status === "DRAFT" || invoice.status === "NOT SIGNED") ? "Save Draft Changes" : `Create Revision ${invoice.revision ? invoice.revision + 1 : 1}`}</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
