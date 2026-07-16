"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  FileText, 
  CreditCard, 
  Calendar as CalendarIcon, 
  Settings2,
  CheckCircle2,
  Loader2,
  AlertCircle,
  Plus
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { toast } from "sonner"
import { createProformaInvoice } from "@/app/actions/invoice"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"

const formSchema = z.object({
  paymentTerms: z.string().optional(),
  remarks: z.string().optional(),
  dueDate: z.string(),
  amount: z.number(),
  vatAmount: z.number()
})

export function ProformaInvoiceDialog({ quotation, admins = [], customTrigger }: { quotation: any, admins?: any[], customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)
  const [lpoNumber, setLpoNumber] = React.useState(quotation?.clientPurchaseOrder || "")
  const [authorizedName, setAuthorizedName] = React.useState("")
  const [signatureImage, setSignatureImage] = React.useState<string | null>(null)
  const router = useRouter()
  const inputStyle = "h-12 rounded-xl border-slate-100 font-bold text-sm bg-slate-50/50"

  const subtotal = (quotation.quotationItems || []).reduce((sum: number, item: any) => sum + (item.unitPrice * item.qty), 0)
  const vatAmount = subtotal * 0.05

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      paymentTerms: "100% Advance Payment",
      remarks: "- CDC (100 % payment by cheque on delivery).",
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      amount: subtotal,
      vatAmount: vatAmount
    }
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!signatureImage) {
      toast.error("Signature image is required to issue Proforma")
      return
    }
    if (!authorizedName) {
      toast.error("Authorized person name is required")
      return
    }
    setIsPending(true)
    try {
      const inv = await createProformaInvoice(quotation.id, {
        amount: values.amount,
        vatAmount: values.vatAmount,
        paymentTerms: values.paymentTerms || "100% Advance Payment",
        remarks: values.remarks,
        dueDate: new Date(values.dueDate),
        lpoNumber: lpoNumber || undefined,
        authorizedByName: authorizedName,
        authorizedBySignature: signatureImage
      })
      toast.success("Proforma Invoice issued")
      setOpen(false)
      router.push(`/dashboard/invoices/${inv.id}`)
    } catch {
      toast.error("Failed to issue proforma")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button variant="outline" size="sm" className="rounded-xl border-slate-200 text-[#17686F] font-bold gap-2">
            <FileText className="h-4 w-4" /> Issue Proforma
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white border-0 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col">
            {/* HEADER */}
            <div className="bg-[#17686F] p-8 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black uppercase tracking-tight">Issue Proforma Invoice</DialogTitle>
                  <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1">Pre-Settlement Financial Record</p>
                </div>
              </div>
            </div>

            <div className="p-8 space-y-8">
              <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 flex items-center justify-between">
                <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-1 block">Total Subtotal</span>
                    <span className="text-2xl font-black text-[#1D3534]">AED {subtotal.toLocaleString()}</span>
                </div>
                <div className="text-right">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">VAT (5%)</span>
                    <span className="text-xl font-bold text-slate-500">AED {vatAmount.toLocaleString()}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Payment Due Date</FormLabel>
                      <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen} modal={true}>
                        <PopoverTrigger className={cn(inputStyle, "w-full flex items-center justify-start font-bold text-left px-4 h-12", !field.value && "text-slate-400")}>
                          <CalendarIcon className="mr-3 h-4 w-4 opacity-50" />
                          {field.value ? new Date(field.value).toLocaleDateString() : "Set maturity date"}
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 rounded-2xl border border-slate-50 bg-white shadow-2xl z-[99999]" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value ? new Date(field.value) : undefined}
                            onSelect={(date) => {
                              if (date) {
                                field.onChange(date.toISOString().split('T')[0])
                                setIsCalendarOpen(false)
                              }
                            }}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="space-y-2">
                  <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Optional LPO Number</FormLabel>
                  <Input 
                    value={lpoNumber} 
                    onChange={(e) => setLpoNumber(e.target.value)} 
                    className={inputStyle} 
                    placeholder="Enter LPO..." 
                  />
                </div>
              </div>

              <FormField
                control={form.control}
                name="paymentTerms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Custom Payment Terms & Installments</FormLabel>
                    <FormControl>
                      <Textarea 
                        {...field} 
                        rows={6}
                        className="rounded-2xl border-slate-100 font-bold text-xs leading-relaxed custom-scrollbar p-6" 
                        placeholder="Define payment milestones..." 
                      />
                    </FormControl>
                    <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks (Beneficiary Details)</FormLabel>
                    <FormControl>
                      <textarea 
                        className={cn(inputStyle, "w-full min-h-[60px] py-3 resize-y p-4")} 
                        placeholder="- CDC (100 % payment by cheque on delivery)." 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Authorized Person</FormLabel>
                  <Input 
                    value={authorizedName} 
                    onChange={(e) => setAuthorizedName(e.target.value)} 
                    className={inputStyle} 
                    placeholder="Enter full name" 
                  />
                </div>
                <div className="space-y-2">
                  <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Signature Upload</FormLabel>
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

              <div className="flex items-start gap-4 p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5" />
                <p className="text-[10px] font-bold text-amber-700 leading-normal">
                    Proforma invoices are pre-billing records. Final Tax Invoices must be generated from Delivery Orders for compliance.
                </p>
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-12 flex-1 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400">Cancel</Button>
              <Button 
                type="submit" 
                disabled={isPending}
                className="h-12 flex-1 rounded-xl bg-[#1D3534] text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-[#1D3534]/20 border-0"
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                Issue Proforma
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
