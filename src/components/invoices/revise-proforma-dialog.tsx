"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Copy, FileEdit, CalendarIcon, Plus } from "lucide-react"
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
  
  const [authorizedName, setAuthorizedName] = useState(invoice.authorizedByName || "")
  const [signatureImage, setSignatureImage] = useState<string | null>(invoice.authorizedBySignature || null)
  const inputStyle = "h-12 rounded-xl border-slate-100 font-bold text-sm bg-slate-50/50"

  async function onSubmit() {
    try {
      setIsSubmitting(true)
      const newInvoice = await reviseProformaInvoice(invoice.id, {
        dueDate: date,
        paymentTerms,
        deliveryTerms,
        remarks,
        authorizedByName: authorizedName,
        authorizedBySignature: signatureImage || undefined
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
      <DialogContent className="max-w-2xl bg-white border-0 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
        {/* HEADER */}
        <div className="bg-[#17686F] p-8 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <FileEdit className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black uppercase tracking-tight">Revise Proforma Invoice</DialogTitle>
              <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1">
                Create a new revision based on {invoice.invoiceNumber} REV{invoice.revision || 0}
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
              <Input 
                value={authorizedName} 
                onChange={(e) => setAuthorizedName(e.target.value)} 
                className={inputStyle} 
                placeholder="Enter full name" 
              />
            </div>
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Signature Upload</Label>
              <div className="h-12 w-full bg-slate-50/50 rounded-xl border border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative cursor-pointer hover:bg-slate-100 transition-colors">
                 <input 
                   type="file" 
                   className="absolute inset-0 opacity-0 cursor-pointer" 
                   accept="image/*"
                   onChange={(e) => {
                     const file = e.target.files?.[0];
                     if (file) {
                       const reader = new FileReader();
                       reader.onloadend = () => {
                         setSignatureImage(reader.result as string);
                       };
                       reader.readAsDataURL(file);
                     }
                   }}
                 />
                 {signatureImage ? (
                   <img src={signatureImage} alt="Signature" className="h-full w-auto object-contain mix-blend-multiply" />
                 ) : (
                   <div className="flex items-center gap-2 text-slate-400 opacity-60">
                     <Plus className="h-4 w-4 text-[#17686F]" />
                     <span className="text-[10px] font-black uppercase tracking-widest">Upload Signature</span>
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
            {isSubmitting ? "Revising..." : (
              <><Copy className="h-4 w-4 mr-2" /> Create Revision {invoice.revision ? invoice.revision + 1 : 1}</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
