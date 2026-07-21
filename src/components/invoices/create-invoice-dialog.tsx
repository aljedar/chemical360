/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { SignatureSelector } from "@/components/signatures/signature-selector"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog"
import { format } from "date-fns"
import { CalendarIcon, Plus, Receipt, User, CreditCard, DollarSign, Calendar as CalendarLucide, Check, Building2, Mail, Phone, MapPin, ArrowRight, Loader2 } from "lucide-react"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { createManualInvoice } from "@/app/actions/invoice"
import { toast } from "sonner"

const itemSchema = z.object({
  jobOrderItemId: z.string().optional(),
  description: z.string(),
  unit: z.string(),
  unitPrice: z.number(),
  quantity: z.number().min(0, "Quantity cannot be negative"),
  total: z.number()
})

const formSchema = z.object({
  jobOrderId: z.string().min(1, "Please select a job order"),
  status: z.string().min(1, "Please select a status"),
  dueDate: z.date(),
  remarks: z.string().optional(),
  clientName: z.string().optional(),
  clientTrn: z.string().optional(),
  clientAddress: z.string().optional(),
  clientEmail: z.string().optional(),
  clientPhone: z.string().optional(),
  lpoNumber: z.string().optional(),
  preparedBy: z.string().min(1, "Prepared by is required"),
  preparedBySignature: z.string().optional(),
  authorizedByName: z.string().optional(),
  authorizedBySignature: z.string().optional(),
  items: z.array(itemSchema)
})

type FormValues = z.infer<typeof formSchema>

interface CreateInvoiceDialogProps {
  jobOrders: { 
    id: string; 
    jobOrderNumber?: string | null;
    client?: any;
    clientPurchaseOrder?: string | null;
    quotation?: { 
      enquiry: { 
        enquiryNumber: string;
        client: any;
      } 
    } | null;
    items?: any[];
  }[]
  employees?: {
    id: string;
    name: string;
    lastName?: string | null;
  }[]
  customTrigger?: React.ReactNode
}

export function CreateInvoiceDialog({ jobOrders, employees = [], customTrigger }: CreateInvoiceDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      jobOrderId: "",
      status: "DRAFT",
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      remarks: "- CDC (100 % payment by cheque on delivery).",
      clientName: "",
      clientTrn: "",
      clientAddress: "",
      clientEmail: "",
      clientPhone: "",
      lpoNumber: "",
      preparedBy: "",
      preparedBySignature: "",
      authorizedByName: "",
      authorizedBySignature: "",
      items: []
    },
  })

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "items"
  })

  const watchedItems = form.watch("items")
  const subtotal = watchedItems.reduce((acc, item) => acc + (item.quantity * item.unitPrice), 0)
  const vatAmount = subtotal * 0.05
  const totalAmount = subtotal + vatAmount

  // Update totals dynamically
  React.useEffect(() => {
    const currentItems = form.getValues("items")
    let needsUpdate = false
    const newItems = currentItems.map(item => {
      const calcTotal = item.quantity * item.unitPrice
      if (item.total !== calcTotal) {
        needsUpdate = true
        return { ...item, total: calcTotal }
      }
      return item
    })
    
    if (needsUpdate) {
      form.setValue("items", newItems, { shouldValidate: true })
    }
  }, [watchedItems, form])

  // On Job Order change, preload details
  const onJobOrderChange = (joId: string) => {
    form.setValue("jobOrderId", joId)
    const jo = jobOrders.find(j => j.id === joId)
    if (jo) {
      const client = jo.quotation?.enquiry?.client
      if (client) {
        form.setValue("clientName", client.name || "")
        form.setValue("clientTrn", client.trn || "")
        form.setValue("clientAddress", client.address || "")
        form.setValue("clientEmail", client.email || "")
        form.setValue("clientPhone", client.phone || "")
      }
      form.setValue("lpoNumber", jo.clientPurchaseOrder || "")

      if (jo.items && jo.items.length > 0) {
        replace(jo.items.map(i => ({
          jobOrderItemId: i.id,
          description: i.itemMaster?.description || "",
          unit: i.itemMaster?.unit || "PCS",
          unitPrice: i.unitPrice || 0,
          quantity: i.quantity || 0,
          total: (i.quantity || 0) * (i.unitPrice || 0)
        })))
      } else {
        replace([])
      }
    }
  }

  async function onSubmit(values: FormValues) {
    try {
      // Filter out zero-quantity items
      const finalItems = values.items.filter(i => i.quantity > 0)
      if (finalItems.length === 0) {
        toast.error("You must include at least one item with a quantity > 0")
        return
      }

      await createManualInvoice({
        jobOrderId: values.jobOrderId,
        amount: subtotal + vatAmount,
        vatAmount: vatAmount,
        status: values.status,
        dueDate: values.dueDate,
        remarks: values.remarks,
        clientName: values.clientName,
        clientTrn: values.clientTrn,
        clientAddress: values.clientAddress,
        clientEmail: values.clientEmail,
        clientPhone: values.clientPhone,
        lpoNumber: values.lpoNumber,
        preparedBy: values.preparedBy,
        preparedBySignature: values.preparedBySignature,
        authorizedByName: values.authorizedByName,
        authorizedBySignature: values.authorizedBySignature,
        items: finalItems
      })

      toast.success("Invoice created successfully")
      setOpen(false)
      form.reset()
    } catch (error) {
      toast.error("Failed to create invoice")
      console.error(error)
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button 
            className="rounded-xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all"
          >
            <Plus className="h-5 w-5" /> Add Invoice
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative flex-shrink-0">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Receipt className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Generate Invoice</h2>
                   <p className="text-white/60 text-sm font-medium">Auto-generated JSF-TINV format</p>
                </div>
             </div>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide p-10 bg-slate-50/50">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                <FormField
                  control={form.control}
                  name="jobOrderId"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <User className="h-3 w-3 text-[#17686F]" /> Source Job Order
                      </FormLabel>
                      <Select onValueChange={onJobOrderChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className={inputStyle}>
                            <SelectValue placeholder="Select reference job order" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-xl">
                          {jobOrders.map((jo) => (
                            <SelectItem key={jo.id} value={jo.id} className="focus:bg-[#17686F]/5 focus:text-[#17686F] cursor-pointer">
                               {jo.jobOrderNumber || `JO-${jo.id.slice(0,8).toUpperCase()}`} - {jo.client?.name || jo.quotation?.enquiry?.client?.name || "No Client"}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
              </div>

              {form.watch("jobOrderId") && (
                <>
                  <div className="grid grid-cols-2 gap-6 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                    <div className="col-span-2 text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-2 flex items-center gap-2">
                      <Building2 className="h-4 w-4" /> Client Snapshot Details
                    </div>
                    <FormField
                      control={form.control}
                      name="clientName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-bold text-slate-500 uppercase">Bill To (Name)</FormLabel>
                          <FormControl><Input {...field} className={inputStyle} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="clientTrn"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-bold text-slate-500 uppercase">TRN N°</FormLabel>
                          <FormControl><Input {...field} className={inputStyle} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="clientAddress"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1"><MapPin className="h-3 w-3"/> Address</FormLabel>
                          <FormControl><Input {...field} className={inputStyle} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="clientEmail"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1"><Mail className="h-3 w-3"/> E-mail</FormLabel>
                          <FormControl><Input {...field} className={inputStyle} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="clientPhone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1"><Phone className="h-3 w-3"/> Phone Number</FormLabel>
                          <FormControl><Input {...field} className={inputStyle} /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="lpoNumber"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel className="text-[10px] font-bold text-slate-500 uppercase">LPO N° (Client Purchase Order)</FormLabel>
                          <FormControl><Input {...field} className={inputStyle} /></FormControl>
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                    <div className="text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                      <Receipt className="h-4 w-4" /> Item Selection
                    </div>
                    {fields.length === 0 ? (
                      <div className="text-center py-6 text-sm text-slate-400 font-medium">No items found for this Job Order.</div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead>
                            <tr className="border-b border-slate-100 text-left text-[10px] font-black text-slate-400 uppercase tracking-widest">
                              <th className="pb-3 pl-2 w-8">N°</th>
                              <th className="pb-3 w-[40%]">Description</th>
                              <th className="pb-3 text-center w-16">Unit</th>
                              <th className="pb-3 text-right">Unit Price</th>
                              <th className="pb-3 text-right w-28">Invoiced Qty</th>
                              <th className="pb-3 text-right">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {fields.map((field, idx) => (
                              <tr key={field.id} className="border-b border-slate-50">
                                <td className="py-3 pl-2 text-xs font-bold text-slate-400">{idx + 1}</td>
                                <td className="py-3">
                                  <FormField control={form.control} name={`items.${idx}.description`} render={({ field }) => (
                                    <Input {...field} className="h-9 text-xs border-0 bg-transparent focus-visible:ring-1" />
                                  )} />
                                </td>
                                <td className="py-3 text-center">
                                  <FormField control={form.control} name={`items.${idx}.unit`} render={({ field }) => (
                                    <span className="text-xs font-bold text-slate-600">{field.value}</span>
                                  )} />
                                </td>
                                <td className="py-3 text-right">
                                  <span className="text-xs font-bold text-slate-600">{form.watch(`items.${idx}.unitPrice`).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                </td>
                                <td className="py-3 px-2">
                                  <FormField control={form.control} name={`items.${idx}.quantity`} render={({ field }) => (
                                    <Input 
                                      type="number" 
                                      step="any"
                                      className="h-9 text-xs text-right font-black text-[#17686F]" 
                                      {...field} 
                                      onChange={e => field.onChange(parseFloat(e.target.value) || 0)} 
                                    />
                                  )} />
                                </td>
                                <td className="py-3 text-right pr-2 font-black text-slate-800 text-xs">
                                  {form.watch(`items.${idx}.total`).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-6 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                            <CreditCard className="h-3 w-3 text-[#17686F]" /> Payment Status
                          </FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger className={inputStyle}>
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-xl">
                              <SelectItem value="DRAFT" className="focus:bg-[#17686F]/5 focus:text-[#17686F]">DRAFT</SelectItem>
                              <SelectItem value="SENT" className="focus:bg-[#17686F]/5 focus:text-[#17686F]">SENT</SelectItem>
                              <SelectItem value="PAID" className="focus:bg-[#17686F]/5 focus:text-[#17686F]">PAID</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="dueDate"
                      render={({ field }) => (
                        <FormItem className="flex flex-col space-y-2">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                            <CalendarLucide className="h-3 w-3 text-[#17686F]" /> Due Date
                          </FormLabel>
                          <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen} modal={true}>
                            <FormControl>
                              <PopoverTrigger 
                                className={cn(
                                  inputStyle,
                                  "w-full text-left inline-flex items-center justify-start h-12 font-bold",
                                  !field.value && "text-slate-400"
                                )}
                              >
                                <CalendarIcon className="mr-3 h-4 w-4 opacity-50" />
                                {field.value instanceof Date && !isNaN(field.value.getTime()) ? (
                                  format(field.value, "dd/MM/yyyy")
                                ) : (
                                  <span className="uppercase tracking-widest text-[10px]">Set maturity date</span>
                                )}
                              </PopoverTrigger>
                            </FormControl>
                            <PopoverContent className="w-auto p-0 rounded-2xl border border-slate-50 bg-white shadow-2xl z-[99999]" align="start">
                              <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={(date) => {
                                  field.onChange(date)
                                  setIsCalendarOpen(false)
                                }}
                                disabled={(date) =>
                                  date < new Date(1900, 0, 1)
                                }
                                initialFocus
                              />
                            </PopoverContent>
                          </Popover>
                          <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="remarks"
                      render={({ field }) => (
                        <FormItem className="col-span-2 space-y-2">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                            <Receipt className="h-3 w-3 text-[#17686F]" /> Remarks (Beneficiary Details)
                          </FormLabel>
                          <FormControl>
                            <textarea 
                              placeholder="e.g. CDC (100 % payment by cheque on delivery)." 
                              className={cn(inputStyle, "w-full min-h-[60px] py-3 resize-y")} 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* PREPARED BY SECTION */}
                  <div className="pt-6 pb-2 border-t border-slate-50">
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-0">
                        <input type="hidden" {...form.register("preparedBySignature")} />
                        <FormField
                          control={form.control}
                          name="preparedBy"
                          render={({ field }) => (
                            <FormItem className="space-y-0">
                              <FormControl>
                                  <SignatureSelector 
                                    value={field.value || ""} 
                                    onChange={field.onChange} 
                                    onSignatureChange={(val) => form.setValue("preparedBySignature", val || "")}
                                    className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"
                                    label="Prepared By (Signee Name)"
                                    previewLabel="Digital Signature"
                                  />
                              </FormControl>
                              <FormMessage className="text-[9px] uppercase font-bold text-rose-500" />
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="space-y-0">
                        <input type="hidden" {...form.register("authorizedBySignature")} />
                        <FormField
                          control={form.control}
                          name="authorizedByName"
                          render={({ field }) => (
                            <FormItem className="space-y-0">
                              <FormControl>
                                  <SignatureSelector 
                                    value={field.value || ""} 
                                    onChange={field.onChange} 
                                    onSignatureChange={(val) => form.setValue("authorizedBySignature", val || "")}
                                    className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"
                                    label="Authorized Person"
                                    previewLabel="Signature Upload"
                                  />
                              </FormControl>
                              <FormMessage className="text-[9px] uppercase font-bold text-rose-500" />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Summary Footer */}
                  <div className="p-6 bg-[#17686F] rounded-2xl text-white shadow-xl flex items-center justify-between">
                     <div>
                       <span className="text-[10px] font-black uppercase tracking-widest text-white/70 block">Calculated Subtotal</span>
                       <span className="text-sm font-bold">AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                     </div>
                     <div>
                       <span className="text-[10px] font-black uppercase tracking-widest text-white/70 block">+ VAT (5%)</span>
                       <span className="text-sm font-bold">AED {vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                     </div>
                     <div className="text-right">
                       <span className="text-[10px] font-black uppercase tracking-widest text-white/70 block">Total Yield</span>
                       <span className="text-2xl font-black">AED {totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                     </div>
                  </div>
                </>
              )}

              <div className="pt-4 flex justify-end gap-4 pb-10">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-12 font-bold uppercase text-[11px] tracking-widest text-slate-400 hover:text-[#2D3436] transition-all px-8 rounded-2xl"
                >
                  Cancel
                </Button>
                <Button 
                   type="submit" 
                   disabled={form.formState.isSubmitting}
                   className="h-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3 px-8"
                >
                  {form.formState.isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin opacity-70" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {form.watch("authorizedBySignature") ? "Authorize & Submit" : "Save as Draft"}
                      <ArrowRight className="w-4 h-4 opacity-70" />
                    </>
                  )}
                </Button>
              </div>

            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
