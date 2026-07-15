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
import { CalendarIcon, Plus, Info, Briefcase, User, Activity, Calendar as CalendarLucide, Check } from "lucide-react"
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
import { createJobOrder } from "@/app/actions/job-order"
import { toast } from "sonner"

const formSchema = z.object({
  isInternal: z.boolean(),
  quotationId: z.string().optional(),
  clientId: z.string().optional(),
  clientPurchaseOrder: z.string().optional(),
  assignedToId: z.string().optional(),
  startDate: z.date().optional(),
  dueDate: z.date().optional(),
  status: z.string().min(1, "Please select a status"),
  preparedBy: z.string().min(1, "Prepared by is required"),
  preparedBySignature: z.string().optional(),
  checkpoints: z.array(z.string()).default([]),
}).refine((data) => {
  if (!data.isInternal && !data.quotationId && !data.clientId) return false;
  return true;
}, {
  message: "Client must be selected for external orders",
  path: ["clientId"]
}).refine((data) => {
  if (!data.isInternal && (!data.clientPurchaseOrder || data.clientPurchaseOrder.trim() === '')) return false;
  return true;
}, {
  message: "Client PO is mandatory for external orders",
  path: ["clientPurchaseOrder"]
})

interface CreateJobOrderDialogProps {
  quotations: { 
    id: string; 
    quotationNumber?: string | null;
    clientPurchaseOrder?: string | null;
    enquiry: { 
      enquiryNumber: string;
      client: { name: string };
    } 
  }[]
  employees: {
    id: string;
    name: string;
    lastName?: string | null;
    department: string;
    employeeCode: string;
  }[]
  clients: {
    id: string;
    name: string;
    clientCode: string | null;
  }[]
  customTrigger?: React.ReactNode
}

export function CreateJobOrderDialog({ quotations, employees, clients, customTrigger }: CreateJobOrderDialogProps) {
  const [open, setOpen] = React.useState(false)

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      isInternal: false,
      quotationId: "",
      clientId: "",
      clientPurchaseOrder: "",
      assignedToId: "",
      startDate: undefined,
      dueDate: undefined,
      status: "OPEN",
      preparedBy: "",
      preparedBySignature: "",
      checkpoints: [] as string[],
    },
  })

  const selectedQuotationId = form.watch("quotationId")
  const selectedQuote = quotations.find(q => q.id === selectedQuotationId)
  const isPoDisabled = !!(selectedQuote && selectedQuote.clientPurchaseOrder && selectedQuote.clientPurchaseOrder.trim() !== "")

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await createJobOrder({
        isInternal: values.isInternal,
        quotationId: values.quotationId && values.quotationId !== "none" ? values.quotationId : undefined,
        clientId: values.clientId && values.clientId !== "none" ? values.clientId : undefined,
        clientPurchaseOrder: values.clientPurchaseOrder,
        assignedToId: values.assignedToId,
        startDate: values.startDate,
        dueDate: values.dueDate,
        status: values.status,
        preparedBy: values.preparedBy,
        preparedBySignature: values.preparedBySignature,
        checkpoints: values.checkpoints,
      })
      toast.success("Job Order initialized")
      setOpen(false)
      form.reset()
    } catch (error: any) {
      toast.error(error.message || "Process Failed")
      console.error(error)
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs disabled:opacity-50 disabled:bg-slate-50 disabled:cursor-not-allowed"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button 
            className="rounded-xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all"
          >
            <Plus className="h-5 w-5" /> Initialize Job Order
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
           {/* DECORATIVE ELEMENTS */}
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Briefcase className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Initialize Job Order</h2>
                   <p className="text-white/60 text-sm font-medium">System Dispatch Protocol // Manufacturing Active</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-10">
              <FormField
                control={form.control}
                name="isInternal"
                render={({ field }) => (
                  <FormItem className="space-y-4">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                      Job Order Type
                    </FormLabel>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          field.onChange(false)
                        }}
                        className={cn(
                          "flex-1 py-4 rounded-xl border-2 transition-all duration-200 text-xs font-black uppercase tracking-widest",
                          !field.value 
                            ? "border-[#17686F] bg-[#17686F]/5 text-[#17686F]" 
                            : "border-slate-100 bg-white text-slate-400 hover:border-slate-200"
                        )}
                      >
                        External (Client)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          field.onChange(true)
                          form.setValue("quotationId", "")
                          form.setValue("clientId", "")
                          form.setValue("clientPurchaseOrder", "")
                        }}
                        className={cn(
                          "flex-1 py-4 rounded-xl border-2 transition-all duration-200 text-xs font-black uppercase tracking-widest",
                          field.value 
                            ? "border-[#17686F] bg-[#17686F]/5 text-[#17686F]" 
                            : "border-slate-100 bg-white text-slate-400 hover:border-slate-200"
                        )}
                      >
                        Internal (JSF)
                      </button>
                    </div>
                  </FormItem>
                )}
              />

              {!form.watch("isInternal") && (
                <>
                  <div className="grid grid-cols-2 gap-10">
                    <FormField
                      control={form.control}
                      name="quotationId"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                            <Info className="h-3 w-3 text-[#17686F]" /> Reference Quote (Optional)
                          </FormLabel>
                          <Select onValueChange={(val) => { 
                              field.onChange(val); 
                              if(val && val !== "none") {
                                form.setValue('clientId', '');
                                const selectedQuote = quotations.find(q => q.id === val);
                                if (selectedQuote && selectedQuote.clientPurchaseOrder) {
                                  form.setValue('clientPurchaseOrder', selectedQuote.clientPurchaseOrder);
                                } else {
                                  form.setValue('clientPurchaseOrder', '');
                                }
                              } else {
                                form.setValue('clientPurchaseOrder', '');
                              }
                            }} value={field.value}>
                            <FormControl>
                              <SelectTrigger className={inputStyle}>
                                <SelectValue placeholder="DIRECT ORDER (NO QUOTE)" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl min-w-[300px]">
                              <SelectItem value="none" className="p-3 text-[#17686F] font-bold hover:bg-[#17686F]/5">
                                -- DIRECT ORDER (NO QUOTE) --
                              </SelectItem>
                              {quotations.map((q) => (
                                <SelectItem key={q.id} value={q.id} className="p-3 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">
                                  {q.quotationNumber || q.enquiry.enquiryNumber} — {q.enquiry.client.name} {q.clientPurchaseOrder ? `[PO: ${q.clientPurchaseOrder}]` : '[NO PO IN DB]'}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                        </FormItem>
                      )}
                    />

                    {!form.watch("quotationId") || form.watch("quotationId") === "none" ? (
                      <FormField
                        control={form.control}
                        name="clientId"
                        render={({ field }) => (
                          <FormItem className="space-y-2">
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                              <User className="h-3 w-3 text-[#17686F]" /> Target Client
                            </FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger className={inputStyle}>
                                  <SelectValue placeholder="SELECT CLIENT..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl min-w-[300px]">
                                {clients.map((c) => (
                                  <SelectItem key={c.id} value={c.id} className="p-3 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">
                                    {c.name} {c.clientCode ? `(${c.clientCode})` : ""}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                          </FormItem>
                        )}
                      />
                    ) : (
                      <div />
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-10">
                    <FormField
                      control={form.control}
                      name="clientPurchaseOrder"
                      render={({ field }) => (
                        <FormItem className="space-y-2">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                            <Activity className="h-3 w-3 text-[#17686F]" /> Client PO Number
                          </FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="ENTER PO REFERENCE..." 
                              className={inputStyle} 
                              {...field} 
                              value={field.value || ""}
                              disabled={isPoDisabled}
                            />
                          </FormControl>
                          <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                        </FormItem>
                      )}
                    />
                  </div>
                </>
              )}
              <div className="grid grid-cols-2 gap-10">
                <FormField
                  control={form.control}
                  name="assignedToId"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <User className="h-3 w-3 text-[#17686F]" /> Lead Personnel
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className={inputStyle}>
                            <SelectValue placeholder="SELECT PERSONNEL..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl min-w-[300px]">
                          {employees.length === 0 ? (
                            <SelectItem value="none" disabled className="p-3 text-slate-400 font-medium text-center hover:bg-transparent focus:bg-transparent">
                              No active employees registered
                            </SelectItem>
                          ) : (
                            employees.map((e) => (
                              <SelectItem key={e.id} value={e.id} className="p-3 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">
                                {e.name} ({e.department})
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                    </FormItem>
                  )}
                />
              </div>

              {/* Checkpoints Selection */}
              <FormField
                control={form.control}
                name="checkpoints"
                render={({ field }) => {
                  const STANDARD_CHECKPOINTS = [
                    "Material Preparation",
                    "Primary Fabrication",
                    "Finishing & Assembly",
                    "Surface Treatment",
                    "Sub-Contracting",
                    "Quality Assurance Review",
                    "Packaging & Dispatch Ready"
                  ]
                  return (
                    <FormItem className="space-y-4 pt-4 border-t border-slate-100">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Check className="h-3 w-3 text-[#17686F]" /> Production Checkpoints
                      </FormLabel>
                      <div className="flex flex-wrap gap-2">
                        {STANDARD_CHECKPOINTS.map((checkpoint) => {
                          const currentValues = field.value || []
                          const isSelected = currentValues.includes(checkpoint)
                          return (
                            <button
                              type="button"
                              key={checkpoint}
                              onClick={() => {
                                const newValue = isSelected
                                  ? currentValues.filter(c => c !== checkpoint)
                                  : [...currentValues, checkpoint]
                                field.onChange(newValue)
                              }}
                              className={cn(
                                "h-8 px-4 text-[9px] font-bold uppercase tracking-widest rounded-full transition-all border",
                                isSelected 
                                  ? "bg-[#17686F] text-white border-[#17686F] shadow-md shadow-[#17686F]/20"
                                  : "bg-white text-slate-500 border-slate-200 hover:border-[#17686F]/30 hover:bg-[#17686F]/5"
                              )}
                            >
                              {checkpoint}
                            </button>
                          )
                        })}
                      </div>
                      <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                    </FormItem>
                  )
                }}
              />

              <div className="grid grid-cols-2 gap-10">
                <FormField
                  control={form.control}
                  name="startDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <CalendarLucide className="h-3 w-3 text-[#17686F]" /> Deployment Date
                      </FormLabel>
                      <Popover>
                        <FormControl>
                          <PopoverTrigger 
                            type="button"
                            className={cn(
                              inputStyle,
                              "w-full text-left inline-flex items-center justify-start",
                              !field.value && "text-slate-300"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>START DATE...</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 text-slate-300" />
                          </PopoverTrigger>
                        </FormControl>
                        <PopoverContent className="w-auto p-0 rounded-2xl border border-slate-100 shadow-2xl" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date("1900-01-01")}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col space-y-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <CalendarLucide className="h-3 w-3 text-rose-500" /> Hard Due Date
                      </FormLabel>
                      <Popover>
                        <FormControl>
                          <PopoverTrigger 
                            type="button"
                            className={cn(
                              inputStyle,
                              "w-full text-left inline-flex items-center justify-start",
                              !field.value && "text-slate-300"
                            )}
                          >
                            {field.value ? (
                              format(field.value, "PPP")
                            ) : (
                              <span>DEADLINE...</span>
                            )}
                            <CalendarIcon className="ml-auto h-4 w-4 text-slate-300" />
                          </PopoverTrigger>
                        </FormControl>
                        <PopoverContent className="w-auto p-0 rounded-2xl border border-slate-100 shadow-2xl" align="start">
                          <Calendar
                            mode="single"
                            selected={field.value}
                            onSelect={field.onChange}
                            disabled={(date) => date < new Date("1900-01-01")}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                    </FormItem>
                  )}
                />
              </div>

              {/* PREPARED BY SECTION */}
              <div className="pt-6 border-t border-slate-50">
                <FormField
                  control={form.control}
                  name="preparedBy"
                  render={({ field }) => (
                    <FormItem className="space-y-2">
                      <div className="flex items-center justify-between">
                        <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By</FormLabel>
                        <div className="relative">
                          <input 
                            type="file" 
                            className="hidden" 
                            id="prepared-sig-jo" 
                            accept="image/*"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const reader = new FileReader();
                                reader.onloadend = () => {
                                  form.setValue('preparedBySignature', reader.result as string);
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                          <label htmlFor="prepared-sig-jo" className="text-[9px] font-black text-[#17686F] uppercase tracking-widest cursor-pointer hover:underline">
                            {form.watch('preparedBySignature') ? "Change Signature" : "Upload Signature"}
                          </label>
                        </div>
                      </div>
                      <FormControl>
                          <div className="relative group">
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <SelectTrigger className={cn(inputStyle, "bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F] pr-20")}>
                                <SelectValue placeholder="SELECT SIGNEE..." />
                              </SelectTrigger>
                              <SelectContent>
                                {employees.map(u => {
                                  const fullName = [u.name, u.lastName].filter(Boolean).join(" ");
                                  return fullName ? (
                                    <SelectItem key={u.id} value={fullName}>
                                      {fullName}
                                    </SelectItem>
                                  ) : null;
                                })}
                              </SelectContent>
                            </Select>
                            {form.watch('preparedBySignature') && (
                              <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none">
                                <img src={form.watch('preparedBySignature')} alt="Signature" className="h-6 w-auto mix-blend-multiply" />
                              </div>
                            )}
                          </div>
                      </FormControl>
                      <FormMessage className="text-[9px] uppercase font-bold text-rose-500" />
                    </FormItem>
                  )}
                />
              </div>

              <div className="pt-8 grid grid-cols-2 gap-6">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-14 font-bold uppercase text-[11px] tracking-widest text-slate-400 hover:text-[#2D3436] transition-all"
                >
                  Discard Request
                </Button>
                <Button 
                  type="submit" 
                  className="h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3"
                >
                   <Check className="h-5 w-5" /> Initialize Production
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
