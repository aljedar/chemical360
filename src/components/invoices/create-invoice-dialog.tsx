/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogHeader
} from "@/components/ui/dialog"
import { format } from "date-fns"
import { CalendarIcon, Plus, Info, Receipt, User, CreditCard, DollarSign, Calendar as CalendarLucide, Check } from "lucide-react"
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

const formSchema = z.object({
  jobOrderId: z.string().min(1, "Please select a job order"),
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  subtotal: z.number().min(0, "Subtotal must be positive"),
  amount: z.number().min(0, "Total must be positive"),
  vatAmount: z.number().min(0, "VAT must be positive"),
  status: z.string().min(1, "Please select a status"),
  dueDate: z.date(),
  remarks: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

const formatCurrency = (val: number | string) => {
  if (val === undefined || val === null || val === "") return ""
  const num = typeof val === "string" ? parseFloat(val.replace(/,/g, "")) : val
  if (isNaN(num)) return ""
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const parseCurrency = (val: string) => {
  return parseFloat(val.replace(/,/g, "")) || 0
}

interface CreateInvoiceDialogProps {
  jobOrders: { 
    id: string; 
    quotation?: { 
      enquiry: { 
        enquiryNumber: string;
        client: { name: string };
      } 
    } | null
  }[]
  customTrigger?: React.ReactNode
}

export function CreateInvoiceDialog({ jobOrders, customTrigger }: CreateInvoiceDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isCalendarOpen, setIsCalendarOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      jobOrderId: "",
      invoiceNumber: `INV-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      subtotal: 0,
      amount: 0,
      vatAmount: 0,
      status: "DRAFT",
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      remarks: "- CDC (100 % payment by cheque on delivery).",
    },
  })

  const subtotalValue = form.watch("subtotal")
  const vatValue = form.watch("vatAmount")
  
  React.useEffect(() => {
    const total = subtotalValue + vatValue
    form.setValue("amount", total)
  }, [subtotalValue, vatValue, form])

  React.useEffect(() => {
    if (subtotalValue > 0) {
      form.setValue("vatAmount", subtotalValue * 0.05)
    }
  }, [subtotalValue, form])

  async function onSubmit(values: FormValues) {
    try {
      await createManualInvoice(values as FormValues)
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
      <DialogContent className="max-w-xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
           {/* DECORATIVE ELEMENTS */}
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Receipt className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Generate Invoice</h2>
                   <p className="text-white/60 text-sm font-medium">Financial Registration Protocol // Active Audit</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-6">
              <FormField
                control={form.control}
                name="jobOrderId"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                      <User className="h-3 w-3 text-[#17686F]" /> Source Job Order
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={inputStyle}>
                          <SelectValue placeholder="Select reference job order" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-xl">
                        {jobOrders.map((jo) => (
                          <SelectItem key={jo.id} value={jo.id} className="focus:bg-[#17686F]/5 focus:text-[#17686F] cursor-pointer">
                             JO-{jo.id.slice(0,8).toUpperCase()} - {jo.quotation?.enquiry?.client?.name || "No Client"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="invoiceNumber"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Receipt className="h-3 w-3 text-[#17686F]" /> Invoice No.
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. INV-2026-X" 
                          className={cn(inputStyle, "uppercase")} 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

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
              </div>

              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="subtotal"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <DollarSign className="h-3 w-3 text-[#17686F]" /> Subtotal Amount
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="text"
                          placeholder="0.00" 
                          className={cn(inputStyle, "text-right")} 
                          defaultValue={formatCurrency(field.value)}
                          onBlur={(e) => {
                            const val = parseCurrency(e.target.value)
                            field.onChange(val)
                            e.target.value = formatCurrency(val)
                          }}
                        />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vatAmount"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <DollarSign className="h-3 w-3 text-[#17686F]" /> VAT Amount (5%)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          type="number"
                          step="0.01"
                          placeholder="0.00" 
                          className={inputStyle} 
                          {...field}
                          onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                        />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem className="space-y-2">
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

              <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between">
                 <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Calculated Yield (Total)</span>
                 <span className="text-lg font-black text-[#17686F]">AED {form.watch("amount").toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>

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
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline"
                            className={cn(
                              inputStyle,
                              "w-full text-left inline-flex items-center justify-start h-12 font-bold",
                              !field.value && "text-slate-400"
                            )}
                          >
                            <CalendarIcon className="mr-3 h-4 w-4 opacity-50" />
                            {field.value instanceof Date && !isNaN(field.value.getTime()) ? (
                              format(field.value, "PPP")
                            ) : (
                              <span className="uppercase tracking-widest text-[10px]">Set maturity date</span>
                            )}
                          </Button>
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

              <div className="pt-8 grid grid-cols-2 gap-6">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-14 font-bold uppercase text-[11px] tracking-widest text-slate-400 hover:text-[#2D3436] transition-all"
                >
                  Cancel
                </Button>
                <Button 
                   type="submit" 
                   className="h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3"
                >
                   <Check className="h-5 w-5" /> Finalize Invoice
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
