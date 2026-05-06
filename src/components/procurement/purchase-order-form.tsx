/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { createPurchaseOrder } from "@/app/actions/procurement"
import { PlusCircle, Trash2, ShoppingBag, ShieldCheck, ArrowRight, Info } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

const formatCurrency = (val: number | string) => {
  if (val === undefined || val === null || val === "") return ""
  const num = typeof val === "string" ? parseFloat(val.replace(/,/g, "")) : val
  if (isNaN(num)) return ""
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const parseCurrency = (val: string) => {
  return parseFloat(val.replace(/,/g, "")) || 0
}

const itemSchema = z.object({
  itemMasterId: z.string().optional(),
  description: z.string().min(1, "Required"),
  qty: z.number().min(0.01),
  unit: z.string().min(1, "Required"),
  unitCost: z.number().min(0),
})

const formSchema = z.object({
  supplierId: z.string().min(1, "Select a supplier"),
  jobOrderId: z.string().optional(),
  type: z.enum(["JOB_ORDER", "MRO", "STOCK"]).default("JOB_ORDER"),
  paymentTerms: z.string().optional(),
  leadTime: z.string().optional(),
  generalRemarks: z.string().optional(),
  items: z.array(itemSchema).min(1, "Add at least one item"),
})

export function PurchaseOrderForm({ 
  suppliers, 
  jobOrders,
  defaultMaterial = "",
  defaultQty = 1
}: { 
  suppliers: any[], 
  jobOrders: any[],
  defaultMaterial?: string,
  defaultQty?: number
}) {
  const router = useRouter()
  const [showAllSuppliers, setShowAllSuppliers] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      supplierId: "",
      jobOrderId: "",
      type: "JOB_ORDER",
      paymentTerms: "",
      leadTime: "",
      generalRemarks: "",
      items: [{ description: defaultMaterial, qty: defaultQty, unitCost: 0, unit: "PCS" }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  })

  const items = useWatch({
    control: form.control,
    name: "items",
  })

  const poType = useWatch({
    control: form.control,
    name: "type",
  })

  const total = items.reduce((acc, item) => acc + (item.qty * item.unitCost || 0), 0)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const result = await createPurchaseOrder(values as any)
      toast.success("Purchase Order issued for production")
      router.push(`/dashboard/procurement`)
      router.refresh()
    } catch (error) {
      toast.error("Procurement authorization failed")
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  const filteredSuppliers = React.useMemo(() => {
    if (showAllSuppliers) return suppliers
    return suppliers.filter(s => s.status === "ACTIVE")
  }, [suppliers, showAllSuppliers])

  return (
    <div className="space-y-10">
       <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="h-16 w-16 bg-gradient-to-br from-[#17686F] to-[#008F72] rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-[#17686F]/20">
               <ShoppingBag className="h-8 w-8" />
            </div>
            <div>
               <h3 className="text-3xl font-black tracking-tight text-[#1D3534]">
                 Resource <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">Acquisition</span>
               </h3>
               <p className="text-[10px] uppercase font-bold tracking-[0.3em] text-slate-400 mt-1">Protocol Active {"//"} Strategic Sourcing</p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-slate-50 shadow-sm">
             <div className="h-2 w-2 rounded-full bg-[#008F72] animate-pulse" />
             <span className="text-[10px] font-black uppercase tracking-widest text-[#1D3534]">System Live Cache</span>
          </div>
       </div>

       <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* VENDOR SELECTION */}
            <div className="bg-white p-10 rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/50 space-y-8">
               <div className="flex items-center justify-between">
                 <div className="flex items-center gap-4">
                    <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                       <Info className="h-4 w-4" />
                    </div>
                    <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Partner Node</span>
                 </div>
                 <button 
                  type="button"
                  onClick={() => setShowAllSuppliers(!showAllSuppliers)}
                  className={cn(
                    "text-[9px] font-black uppercase tracking-tighter px-3 py-1 rounded-full transition-all border",
                    showAllSuppliers ? "bg-rose-50 text-rose-600 border-rose-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"
                  )}
                 >
                   {showAllSuppliers ? "Override Active (All Vendors)" : "AVL Active (Approved Only)"}
                 </button>
               </div>
               
               <div className="space-y-4">
                 <label className="text-[10px] font-black uppercase tracking-widest text-slate-300 ml-1">Preferred Vendor</label>
                 <Select onValueChange={(val: string) => form.setValue("supplierId", val)}>
                   <SelectTrigger className="rounded-2xl h-14 bg-slate-50 border-0 text-[#1D3534] font-black uppercase text-[10px] tracking-[0.2em] px-6 focus:ring-2 ring-[#17686F]/20">
                     <SelectValue placeholder="SELECT SUPPLIER..." />
                   </SelectTrigger>
                   <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-2xl">
                     {filteredSuppliers.map(s => (
                       <SelectItem key={s.id} value={s.id} className="p-4 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors cursor-pointer text-[10px] font-bold uppercase tracking-widest">
                         {s.name} {s.status !== "ACTIVE" && <span className="ml-2 text-rose-500 opacity-50">[{s.status}]</span>}
                       </SelectItem>
                     ))}
                   </SelectContent>
                 </Select>
               </div>
            </div>

            {/* PO TYPE SELECTION */}
            <div className="bg-white p-10 rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/50 space-y-8">
               <div className="flex items-center gap-4 mb-2">
                  <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                     <ArrowRight className="h-4 w-4" />
                  </div>
                  <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Acquisition Type</span>
               </div>
               
               <div className="grid grid-cols-3 gap-2">
                 {["JOB_ORDER", "MRO", "STOCK"].map((t) => (
                   <button
                    key={t}
                    type="button"
                    onClick={() => form.setValue("type", t as any)}
                    className={cn(
                      "h-14 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all border flex flex-col items-center justify-center gap-1",
                      poType === t ? "bg-[#17686F] text-white border-[#17686F] shadow-lg shadow-[#17686F]/20" : "bg-slate-50 text-slate-400 border-slate-100 hover:bg-slate-100"
                    )}
                   >
                     {t.replace('_', ' ')}
                   </button>
                 ))}
               </div>
            </div>

            {/* OPERATIONAL LINKAGE */}
            <div className="bg-white p-10 rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/50 space-y-8">
               <div className="flex items-center gap-4 mb-2">
                  <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                     <Activity className="h-4 w-4" />
                  </div>
                  <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Operational Link</span>
               </div>
               
               <div className="space-y-4">
                 <label className="text-[10px] font-black uppercase tracking-widest text-slate-300 ml-1">Target Operation</label>
                 {poType === "JOB_ORDER" ? (
                    <Select onValueChange={(val: string) => form.setValue("jobOrderId", val)}>
                      <SelectTrigger className="rounded-2xl h-14 bg-slate-50 border-0 text-[#1D3534] font-black uppercase text-[10px] tracking-[0.2em] px-6 focus:ring-2 ring-[#17686F]/20">
                        <SelectValue placeholder="LINK ACTIVE JO..." />
                      </SelectTrigger>
                      <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-2xl">
                        {jobOrders.map(j => (
                          <SelectItem key={j.id} value={j.id} className="p-4 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors cursor-pointer text-[10px] font-bold uppercase tracking-widest">
                            JO-{j.id.slice(0, 8).toUpperCase()} {" // "} {j.quotation?.enquiry?.client?.name || "UNBOUND"}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                 ) : (
                    <div className="h-14 rounded-2xl bg-slate-100/50 border border-slate-100 flex items-center px-6 text-[10px] font-black text-slate-400 uppercase tracking-widest italic">
                       {poType} Link Autogenerated
                    </div>
                 )}
               </div>
            </div>
         </div>

         {/* ACQUISITION METADATA */}
         <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300 ml-4">Payment Terms</label>
              <input {...form.register("paymentTerms")} className={inputStyle + " w-full h-14 rounded-[1.5rem]"} placeholder="e.g. 50% Advance, 50% on Delivery..." />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300 ml-4">Expected Leadtime</label>
              <input {...form.register("leadTime")} className={inputStyle + " w-full h-14 rounded-[1.5rem]"} placeholder="e.g. 10 Working Days..." />
            </div>
            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300 ml-4">General Remarks</label>
              <input {...form.register("generalRemarks")} className={inputStyle + " w-full h-14 rounded-[1.5rem]"} placeholder="Internal notes or special instructions..." />
            </div>
         </div>

         <div className="bg-white rounded-[2.5rem] border-0 shadow-2xl shadow-slate-200/60 overflow-hidden">
            <div className="bg-[#F8F9FA]/50 p-8 px-10 border-b border-slate-50 flex items-center justify-between">
               <div className="flex items-center gap-4">
                  <div className="h-4 w-4 rounded-sm bg-[#17686F]" />
                  <span className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">Bill of Materials Registry</span>
               </div>
               <Button 
                 type="button" 
                 onClick={() => append({ description: "", qty: 1, unitCost: 0, unit: "PCS" })}
                 className="rounded-xl h-10 px-6 bg-white text-[#17686F] hover:bg-[#17686F] hover:text-white transition-all font-black uppercase text-[9px] tracking-[0.2em] border border-[#17686F]/10 gap-2 shadow-sm"
               >
                 <PlusCircle className="h-4 w-4" /> Append Line Item
               </Button>
            </div>
            
            <Table>
               <TableHeader className="bg-slate-50/30">
                  <TableRow className="hover:bg-transparent border-b border-slate-50 h-16">
                     <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] pl-10">Item Description</TableHead>
                     <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] w-[120px] text-center">Unit</TableHead>
                     <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] w-[140px] text-center">Unit Count</TableHead>
                     <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] w-[200px] text-right">Unit Value</TableHead>
                     <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] w-[220px] text-right pr-10">Total Allocation</TableHead>
                     <TableHead className="w-16"></TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                 {fields.map((field, index) => (
                   <TableRow key={field.id} className="border-b border-slate-50 hover:bg-slate-50/30 transition-all h-20 group">
                     <TableCell className="pl-10">
                       <input 
                         {...form.register(`items.${index}.description`)} 
                         className={inputStyle + " w-full h-11 bg-slate-50/50 border-0"}
                         placeholder="ITEM DESCRIPTION..."
                       />
                     </TableCell>
                     <TableCell className="text-center">
                       <input 
                         {...form.register(`items.${index}.unit`)} 
                         className={inputStyle + " w-20 h-11 bg-slate-50/50 border-0 text-center"}
                         placeholder="PCS"
                       />
                     </TableCell>
                     <TableCell className="text-center">
                       <input 
                         type="number"
                         {...form.register(`items.${index}.qty`, { valueAsNumber: true })} 
                         className={inputStyle + " w-24 h-11 bg-slate-50/50 border-0 text-center"}
                       />
                     </TableCell>
                     <TableCell className="text-right">
                       <input 
                         type="text"
                         className={inputStyle + " w-40 h-11 bg-slate-50/50 border-0 text-right"}
                         placeholder="0.00"
                         defaultValue={formatCurrency(form.getValues(`items.${index}.unitCost`))}
                         onBlur={(e) => {
                           const val = parseCurrency(e.target.value)
                           form.setValue(`items.${index}.unitCost`, val)
                           e.target.value = formatCurrency(val)
                         }}
                       />
                     </TableCell>
                     <TableCell className="text-right font-black text-[13px] text-[#1D3534] pr-10">
                       AED {((items[index]?.qty || 0) * (items[index]?.unitCost || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                     </TableCell>
                     <TableCell className="pr-6">
                       <Button 
                         type="button" 
                         variant="ghost" 
                         onClick={() => remove(index)}
                         className="text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl h-10 w-10 p-0 transition-all"
                       >
                         <Trash2 className="h-4 w-4" />
                       </Button>
                     </TableCell>
                   </TableRow>
                 ))}
               </TableBody>
            </Table>

            <div className="p-10 border-t border-slate-50 bg-[#F8F9FA]/30 flex flex-col items-end">
               <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 mb-3">Authorized Purchase Value</span>
               <div className="text-5xl font-black tracking-tighter text-[#1D3534] leading-none">
                  AED <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
               </div>
            </div>
         </div>

         <div className="flex flex-col md:flex-row items-center justify-between gap-8 pt-6">
            <div className="flex items-center gap-5 bg-white p-6 px-8 rounded-3xl border border-slate-100 shadow-sm w-full md:w-auto">
               <ShieldCheck className="h-8 w-8 text-[#17686F] opacity-20" />
               <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1D3534] leading-tight">Operational Compliance</p>
                  <p className="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Protocol Active Registry // Secure Audit</p>
               </div>
            </div>
            
            <div className="flex gap-6 w-full md:w-auto">
               <Button 
                 type="button" 
                 variant="ghost" 
                 className="rounded-2xl h-16 px-10 text-[11px] font-black uppercase tracking-[0.3em] text-slate-300 hover:text-rose-600 transition-all"
                 onClick={() => router.back()}
               >
                 Abort Session
               </Button>
               <Button 
                 type="submit" 
                 className="rounded-2xl h-16 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-black uppercase text-[11px] tracking-[0.3em] shadow-2xl shadow-[#17686F]/40 hover:scale-[1.02] transition-all border-0 gap-4 px-12"
               >
                 Authorize & Issue Order <ArrowRight className="h-5 w-5" />
               </Button>
            </div>
         </div>
       </form>
    </div>
  )
}

function Activity({ className }: { className?: string }) {
  return (
    <svg 
      xmlns="http://www.w3.org/2000/svg" 
      width="24" 
      height="24" 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke="currentColor" 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round" 
      className={className}
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}
