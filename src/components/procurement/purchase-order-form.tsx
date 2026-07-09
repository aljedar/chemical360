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
import { createPurchaseOrder, updatePurchaseOrder } from "@/app/actions/procurement"
import { PlusCircle, Trash2, ShoppingBag, ShieldCheck, ArrowRight, Info, Search, X, Check, Activity, CreditCard, Clock, FileText } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"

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
  id: z.string().optional(),
  itemMasterId: z.string().optional(),
  description: z.string().min(1, "Required"),
  qty: z.number().min(0.01),
  unit: z.string().min(1, "Required"),
  unitCost: z.number().min(0),
})

const formSchema = z.object({
  supplierId: z.string().min(1, "Select a supplier"),
  jobOrderId: z.string().optional(),
  type: z.enum(["JOB_ORDER", "MRO", "STOCK"]),
  paymentTerms: z.string().optional(),
  deliveryTerms: z.string().optional(),
  leadTime: z.string().optional(),
  generalRemarks: z.string().optional(),
  authorizedBy: z.string().optional(),
  authorizedBySignature: z.string().optional(),
  items: z.array(itemSchema).min(1, "Add at least one item"),
})

export function PurchaseOrderForm({ 
  suppliers, 
  jobOrders,
  itemMasters = [],
  users = [],
  defaultMaterial = "",
  defaultQty = 1,
  initialData = null
}: { 
  suppliers: any[], 
  jobOrders: any[],
  itemMasters?: any[],
  users?: any[],
  defaultMaterial?: string,
  defaultQty?: number,
  initialData?: any
}) {
  const router = useRouter()
  const [showAllSuppliers, setShowAllSuppliers] = React.useState(false)
  const isEdit = !!initialData

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      supplierId: initialData?.supplierId || "",
      jobOrderId: initialData?.jobOrderId || "",
      type: initialData?.type || "JOB_ORDER",
      paymentTerms: initialData?.paymentTerms || "",
      deliveryTerms: initialData?.deliveryTerms || "",
      leadTime: initialData?.leadTime || "",
      generalRemarks: initialData?.generalRemarks || "",
      authorizedBy: initialData?.authorizedBy || "",
      authorizedBySignature: initialData?.authorizedBySignature || "",
      items: initialData?.items.map((item: any) => ({
        id: item.id,
        itemMasterId: item.itemMasterId || "",
        description: item.description,
        qty: item.qty,
        unit: item.unit,
        unitCost: item.unitCost,
      })) || [
        { description: defaultMaterial, qty: defaultQty, unit: "PCS", unitCost: 0 }
      ],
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

  const subtotal = items.reduce((acc, item) => acc + (item.qty * item.unitCost || 0), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      if (isEdit) {
        const result = await updatePurchaseOrder(initialData.id, values as any)
        if (result.success) {
          toast.success("Purchase Order revision authorized")
          router.push(`/dashboard/procurement`)
          router.refresh()
        } else {
          toast.error((result as any).message || "Revision authorization failed")
        }
      } else {
        const result = await createPurchaseOrder(values as any)
        if (result.success) {
          toast.success("Purchase Order issued for production")
          router.push(`/dashboard/procurement`)
          router.refresh()
        } else {
          toast.error((result as any).message || "Procurement authorization failed")
        }
      }
    } catch (error) {
      console.error("Submission error:", error)
      toast.error(error instanceof Error ? error.message : (isEdit ? "Revision authorization failed" : "Procurement authorization failed"))
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs outline-none"

  const filteredSuppliers = React.useMemo(() => {
    if (showAllSuppliers) return suppliers
    return suppliers.filter(s => s.status === "ACTIVE" || s.status === "ON_TRIAL")
  }, [suppliers, showAllSuppliers])

  const [supplierSearchOpen, setSupplierSearchOpen] = React.useState(false)
  const [activeItemSuggestion, setActiveItemSuggestion] = React.useState<{index: number} | null>(null)

  function SuggestionDropdown({
    items,
    onSelect,
    visible,
  }: {
    items: { primary: string; secondary: string; accent?: string }[]
    onSelect: (i: number) => void
    visible: boolean
  }) {
    if (!visible || items.length === 0) return null
  
    return (
      <div
        className="absolute top-[calc(100%+4px)] left-0 min-w-[300px] z-[9999] bg-white border border-slate-100 rounded-xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {items.map((item, i) => (
          <div
            key={i}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onSelect(i)}
            className="p-3 px-4 cursor-pointer border-b border-slate-50 last:border-0 flex flex-col gap-0.5 hover:bg-[#17686F]/5 transition-colors"
          >
            <span className="text-[11px] font-black text-[#1D3534] font-mono flex items-center justify-between">
              {item.primary}
              {item.accent && <span className="text-[#17686F] ml-2">{item.accent}</span>}
            </span>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest truncate">
              {item.secondary}
            </span>
          </div>
        ))}
      </div>
    )
  }

  function fillFromMaster(index: number, m: any) {
    form.setValue(`items.${index}.description`, m.description || "", { shouldValidate: true })
    form.setValue(`items.${index}.unit`, m.unit || "PCS", { shouldValidate: true })
    form.setValue(`items.${index}.unitCost`, m.totalCost || 0, { shouldValidate: true })
    form.setValue(`items.${index}.itemMasterId`, m.id, { shouldValidate: true })
    setActiveItemSuggestion(null)
  }

  return (
    <div className="space-y-10">
       <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="h-16 w-16 bg-gradient-to-br from-[#17686F] to-[#008F72] rounded-[1.5rem] flex items-center justify-center text-white shadow-xl shadow-[#17686F]/20">
               <ShoppingBag className="h-8 w-8" />
            </div>
            <div>
               <h3 className="text-3xl font-black tracking-tight text-[#1D3534]">
                 {isEdit ? "Document" : "Resource"} <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">{isEdit ? "Revision" : "Acquisition"}</span>
               </h3>
               <p className="text-[10px] uppercase font-bold tracking-[0.3em] text-slate-400 mt-1">
                 {isEdit ? `Modifying PO: ${initialData.poNumber} // REV ${initialData.revision}` : "Protocol Active // Strategic Sourcing"}
               </p>
            </div>
          </div>
          <div className="flex items-center gap-3 bg-white px-6 py-3 rounded-2xl border border-slate-50 shadow-sm">
             <div className="h-2 w-2 rounded-full bg-[#008F72] animate-pulse" />
             <span className="text-[10px] font-black uppercase tracking-widest text-[#1D3534]">System Live Cache</span>
          </div>
       </div>

       <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
             {/* BOX 1: VENDOR SELECTION */}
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
                    {showAllSuppliers ? "Override Active (All Vendors)" : "AVL Active (Approved & Trial)"}
                  </button>
                </div>
                
                <div className="space-y-4">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-300 ml-1">Preferred Vendor Registry</label>
                  <Popover open={supplierSearchOpen} onOpenChange={setSupplierSearchOpen}>
                    <PopoverTrigger
                       className="flex items-center justify-between w-full rounded-2xl h-14 bg-slate-50 border-0 text-[#1D3534] font-black uppercase text-[10px] tracking-[0.2em] px-6 focus:ring-2 ring-[#17686F]/20 transition-all hover:bg-slate-100/50"
                    >
                      {form.watch("supplierId") 
                        ? suppliers.find(s => s.id === form.getValues("supplierId"))?.name 
                        : "SELECT SUPPLIER..."}
                      <Search className="ml-2 h-4 w-4 shrink-0 opacity-20" />
                    </PopoverTrigger>
                    <PopoverContent className="w-[350px] p-0 rounded-2xl border border-slate-100 shadow-2xl overflow-hidden" align="start">
                      <Command className="bg-white">
                        <CommandInput placeholder="Search vendor registry..." className="h-12 border-0 focus:ring-0 text-[11px] font-bold" />
                        <CommandList className="max-h-[300px]">
                          <CommandEmpty className="p-6 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest">No matching partners found.</CommandEmpty>
                          <CommandGroup>
                            {filteredSuppliers.map((s) => (
                              <CommandItem
                                key={s.id}
                                value={s.name}
                                onSelect={() => {
                                  form.setValue("supplierId", s.id)
                                  setSupplierSearchOpen(false)
                                }}
                                className="p-4 flex items-center justify-between cursor-pointer hover:bg-[#17686F]/5 aria-selected:bg-[#17686F]/5 transition-colors"
                              >
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1D3534]">{s.name}</span>
                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                                    {s.supplierCode || "PENDING"} {" // "} {s.country || "GLOBAL"}
                                  </span>
                                </div>
                                {form.watch("supplierId") === s.id && <Check className="h-3 w-3 text-[#17686F]" />}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                </div>
             </div>

             {/* BOX 2: ACQUISITION & OPERATIONAL LINK */}
             <div className="bg-white p-10 rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/50 space-y-10">
                <div className="grid grid-cols-2 gap-10">
                   <div className="space-y-6">
                      <div className="flex items-center gap-4">
                         <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                            <ArrowRight className="h-4 w-4" />
                         </div>
                         <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Acquisition Type</span>
                      </div>
                      <div className="grid grid-cols-1 gap-2">
                        {["JOB_ORDER", "MRO", "STOCK"].map((t) => (
                          <button
                           key={t}
                           type="button"
                           onClick={() => form.setValue("type", t as any)}
                           className={cn(
                             "h-12 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all border flex items-center justify-center",
                             poType === t ? "bg-[#17686F] text-white border-[#17686F] shadow-md shadow-[#17686F]/20" : "bg-slate-50 text-slate-400 border-slate-100 hover:bg-slate-100"
                           )}
                          >
                            {t.replace('_', ' ')}
                          </button>
                        ))}
                      </div>
                   </div>

                   <div className="space-y-6">
                      <div className="flex items-center gap-4">
                         <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                            <Activity className="h-4 w-4" />
                         </div>
                         <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Operational Link</span>
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-300 ml-1">Target Operation</label>
                        {poType === "JOB_ORDER" ? (
                           <Select onValueChange={(val: string) => form.setValue("jobOrderId", val)}>
                             <SelectTrigger className="rounded-2xl h-14 bg-slate-50 border-0 text-[#1D3534] font-black uppercase text-[10px] tracking-[0.2em] px-6 focus:ring-2 ring-[#17686F]/20">
                               <SelectValue placeholder="LINK ACTIVE JO..." />
                             </SelectTrigger>
                             <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-2xl">
                               {jobOrders.map(j => (
                                 <SelectItem key={j.id} value={j.id} className="p-4 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors cursor-pointer text-[10px] font-bold uppercase tracking-widest">
                                   {j.jobOrderNumber || `JO-${j.id.slice(0, 8).toUpperCase()}`} {" // "} {j.quotation?.enquiry?.client?.name || j.client?.name || "UNBOUND"}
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
             </div>

             {/* BOX 3: PAYMENT TERMS, DELIVERY TERMS & LEADTIME */}
             <div className="bg-white p-10 rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/50">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                   <div className="space-y-4">
                      <div className="flex items-center gap-4">
                         <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                            <CreditCard className="h-4 w-4" />
                         </div>
                         <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Payment Terms</span>
                      </div>
                      <input {...form.register("paymentTerms")} className={inputStyle + " w-full h-14 rounded-2xl bg-slate-50 border-0"} placeholder="e.g. 50% Advance..." />
                   </div>
                   <div className="space-y-4">
                      <div className="flex items-center gap-4">
                         <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                            <Activity className="h-4 w-4" />
                         </div>
                         <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Delivery Terms</span>
                      </div>
                      <input {...form.register("deliveryTerms")} className={inputStyle + " w-full h-14 rounded-2xl bg-slate-50 border-0"} placeholder="e.g. Ex-Factory..." />
                   </div>
                   <div className="space-y-4">
                      <div className="flex items-center gap-4">
                         <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                            <Clock className="h-4 w-4" />
                         </div>
                         <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">Expected Timeline</span>
                      </div>
                      <input {...form.register("leadTime")} className={inputStyle + " w-full h-14 rounded-2xl bg-slate-50 border-0"} placeholder="e.g. 10 Working Days..." />
                   </div>
                </div>
             </div>

             {/* BOX 4: GENERAL REMARKS */}
             <div className="bg-white p-10 rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/50 space-y-4">
                <div className="flex items-center gap-4">
                   <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                      <FileText className="h-4 w-4" />
                   </div>
                   <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">General Remarks & Scope</span>
                </div>
                <textarea {...form.register("generalRemarks")} className={cn(inputStyle, "w-full min-h-[100px] py-4 rounded-2xl bg-slate-50 border-0 resize-y")} placeholder="Internal notes or special instructions..." />
             </div>
          </div>

         <div className="bg-white rounded-[2.5rem] border-0 shadow-2xl shadow-slate-200/60 overflow-visible">
            <div className="bg-[#F8F9FA]/50 p-8 px-10 border-b border-slate-50 flex items-center justify-between rounded-t-[2.5rem]">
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
            
            <Table className="scrollbar-hide overflow-visible">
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
                     <TableCell className="pl-10 relative overflow-visible">
                       <div className="relative">
                         <input 
                           {...form.register(`items.${index}.description`)} 
                           className={inputStyle + " w-full h-11 bg-slate-50/50 border-0"}
                           placeholder="ITEM DESCRIPTION..."
                           autoComplete="off"
                           onChange={(e) => {
                             form.register(`items.${index}.description`).onChange(e)
                             setActiveItemSuggestion(e.target.value.length > 0 ? { index } : null)
                           }}
                           onBlur={() => setTimeout(() => setActiveItemSuggestion(null), 200)}
                         />
                         <SuggestionDropdown
                           visible={activeItemSuggestion?.index === index}
                           items={itemMasters
                             .filter((m: any) => 
                               (m.description || "").toLowerCase().includes((items[index]?.description || "").toLowerCase()) ||
                               (m.itemCode || "").toLowerCase().includes((items[index]?.description || "").toLowerCase())
                             )
                             .slice(0, 6)
                             .map((m: any) => ({ 
                               primary: m.itemCode, 
                               secondary: m.description ?? "",
                               accent: m.unit ? `[${m.unit}]` : undefined
                             }))
                           }
                           onSelect={(i) => {
                             const matches = itemMasters.filter((m: any) => 
                               (m.description || "").toLowerCase().includes((items[index]?.description || "").toLowerCase()) ||
                               (m.itemCode || "").toLowerCase().includes((items[index]?.description || "").toLowerCase())
                             ).slice(0, 6)
                             fillFromMaster(index, matches[i])
                           }}
                         />
                       </div>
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

            <div className="p-10 border-t border-slate-50 bg-[#F8F9FA]/30 flex flex-col md:flex-row items-end md:justify-between rounded-b-[2.5rem] gap-6">
               <div className="text-right space-y-2 flex-1 md:flex-none w-full md:min-w-[300px]">
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="text-[10px] font-black uppercase tracking-widest">Gross Valuation</span>
                    <span className="text-sm font-black">AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between items-center text-slate-400">
                    <span className="text-[10px] font-black uppercase tracking-widest">VAT Adjustment (5%)</span>
                    <span className="text-sm font-black">AED {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
               </div>
               <div className="flex flex-col items-end border-t border-slate-200 md:border-0 pt-4 md:pt-0 w-full md:w-auto">
                  <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#1D3534] mb-3">Total Amount</span>
                  <div className="text-5xl font-black tracking-tighter text-[#17686F] leading-none">
                     AED <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
               </div>
            </div>
         </div>

          {/* SEPARATE ROW FOR SIGNATURE & AUTHORIZATION */}
          <div className="pt-8">
             <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="flex items-center gap-6 flex-1">
                   <div className="h-14 w-14 rounded-2xl bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                      <ShieldCheck className="h-7 w-7" />
                   </div>
                   <div className="flex-1">
                      <p className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534] leading-tight">Operational Compliance</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">Protocol Active Registry {" // "} Secure Audit</p>
                   </div>
                </div>

                <div className="h-12 w-px bg-slate-100 hidden lg:block mx-4" />

                <div className="flex flex-col gap-2 flex-1 max-w-md w-full">
                   <div className="flex items-center justify-between gap-4">
                      <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Authorized By</label>
                      <input 
                        type="file" 
                        id="po-sig" 
                        className="hidden" 
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0]
                          if (file) {
                            const reader = new FileReader()
                            reader.onloadend = () => form.setValue("authorizedBySignature", reader.result as string)
                            reader.readAsDataURL(file)
                          }
                        }}
                      />
                      <label htmlFor="po-sig" className="text-[8px] font-black text-[#17686F] uppercase tracking-widest cursor-pointer hover:underline underline-offset-4">
                        {form.watch("authorizedBySignature") ? "Change Signature" : "Upload Registry Signature"}
                      </label>
                   </div>
                   <div className="relative group">
                      <input 
                        {...form.register("authorizedBy")}
                        list="users-list-po"
                        className="rounded-xl h-11 bg-slate-50 border border-slate-100 text-[11px] font-bold px-4 w-full focus:ring-1 ring-[#17686F]/20 outline-none"
                        placeholder="NAME TO SIGN..."
                      />
                      <datalist id="users-list-po">
                        {users.map((u: any) => {
                          const fullName = u.name
                          return fullName ? <option key={u.id} value={fullName} /> : null
                        })}
                      </datalist>
                      {form.watch("authorizedBySignature") && (
                        <div className="absolute top-1/2 -translate-y-1/2 right-2 flex items-center bg-white px-2 py-1 rounded-lg border border-slate-100 shadow-sm">
                           {/* eslint-disable-next-line @next/next/no-img-element */}
                           <img src={form.watch("authorizedBySignature")} className="h-5 w-auto mix-blend-multiply" alt="Sig" />
                        </div>
                      )}
                   </div>
                </div>
             </div>
          </div>

          {/* ACTION BUTTONS ROW */}
          <div className="pt-6">
             <div className="flex justify-end gap-4">
                <Button 
                  type="button" 
                  variant="ghost" 
                  className="rounded-2xl h-16 px-10 text-[11px] font-black uppercase tracking-[0.3em] text-slate-300 hover:text-rose-600 transition-all"
                  onClick={() => router.back()}
                >
                  Abort
                </Button>
                <Button 
                  type="submit" 
                  disabled={form.formState.isSubmitting || !form.watch("authorizedBy") || !form.watch("authorizedBySignature")}
                  className="rounded-2xl h-16 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-black uppercase text-[11px] tracking-[0.3em] shadow-2xl shadow-[#17686F]/40 hover:scale-[1.02] transition-all border-0 gap-4 px-12 disabled:opacity-50"
                >
                  {form.formState.isSubmitting ? "Generating..." : "Authorize & Send for Approval"} <ArrowRight className="h-5 w-5" />
                </Button>
             </div>
          </div>
       </form>
    </div>
  )
}

