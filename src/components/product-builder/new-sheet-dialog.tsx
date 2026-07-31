"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  Settings2, 
  Info, 
  Layers,
  Box,
  Truck,
  History,
  FileSpreadsheet,
  ArrowRight,
  ChevronRight,
  AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { getProducts, getServices, getBOQItems, getNextSheetNumber, createManufacturingSheet, updateManufacturingSheet, getManufacturingSheet } from "@/app/actions/product-builder"
import { ActivityTimeline } from "@/components/ui/ActivityTimeline"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { FileText } from "lucide-react"
import { exportManufacturingSheetPDF } from "@/lib/utils/pdf-export"

const formSchema = z.object({
  sheetNumber: z.string(),
  revision: z.coerce.number().default(0),
  itemMasterId: z.string().min(1, "Required"),
  isBoughtProduct: z.boolean().default(false),
  reasonForUpdate: z.string().optional(),
  subAssemblies: z.array(z.object({
    referenceDrawingNo: z.string().min(1),
    revision: z.coerce.number().default(0),
    details: z.string().optional()
  })),
  operations: z.array(z.object({
    stepNo: z.coerce.number(),
    operation: z.string().min(1),
    machineId: z.string().optional(),
    unit: z.string().default("h"),
    qtyPerUnit: z.coerce.number().default(1),
    details: z.string().optional()
  })),
  outsourced: z.array(z.object({
    stepNo: z.coerce.number(),
    itemMasterId: z.string().min(1),
    serviceType: z.string().optional(),
    details: z.string().optional()
  })),
  boq: z.array(z.object({
    family: z.string().min(1),
    itemMasterId: z.string().min(1),
    qty: z.coerce.number().min(0.01),
    details: z.string().optional()
  }))
})

export function NewSheetDialog({ customTrigger, editId }: { customTrigger?: React.ReactNode, editId?: string }) {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState(1)
  const [products, setProducts] = React.useState<any[]>([])
  const [services, setServices] = React.useState<any[]>([])
  const [allMaterials, setAllMaterials] = React.useState<any[]>([])
  const [selectedProduct, setSelectedProduct] = React.useState<any>(null)
  const router = useRouter()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      sheetNumber: "",
      revision: 0,
      itemMasterId: "",
      isBoughtProduct: false,
      subAssemblies: [],
      operations: [],
      outsourced: [],
      boq: []
    }
  })

  const watched = useWatch({ control: form.control })

  React.useEffect(() => {
    if (open) {
      Promise.all([getProducts(), getServices(), getBOQItems(), getNextSheetNumber()]).then(([p, s, m, sn]) => {
        setProducts(p)
        setServices(s)
        setAllMaterials(m)
        if (!editId) {
            form.setValue("sheetNumber", sn)
        }
      })

      if (editId) {
        getManufacturingSheet(editId).then(data => {
            if (data) {
                form.reset({
                    sheetNumber: data.sheetNumber,
                    revision: data.revision,
                    itemMasterId: data.itemMasterId,
                    isBoughtProduct: data.isBoughtProduct,
                    reasonForUpdate: data.reasonForUpdate || "",
                    subAssemblies: data.subAssemblies.map(s => ({ 
                        referenceDrawingNo: s.referenceDrawingNo, 
                        revision: s.revision, 
                        details: s.details || "" 
                    })),
                    operations: data.operations.map(o => ({ 
                        stepNo: o.stepNo, 
                        operation: o.operation, 
                        machineId: o.machineId || "", 
                        unit: o.unit, 
                        qtyPerUnit: o.qtyPerUnit, 
                        details: o.details || "" 
                    })),
                    outsourced: data.outsourced.map(o => ({ 
                        stepNo: o.stepNo, 
                        itemMasterId: o.itemMasterId, 
                        serviceType: o.serviceType || "", 
                        details: o.details || "" 
                    })),
                    boq: data.boq.map(b => ({ 
                        family: b.family, 
                        itemMasterId: b.itemMasterId, 
                        qty: b.qty, 
                        details: b.details || "" 
                    }))
                })
                setSelectedProduct(data.itemMaster)
            }
        })
      }
    }
  }, [open, editId, form])

  const { fields: subFields, append: appendSub, remove: removeSub } = useFieldArray({ control: form.control, name: "subAssemblies" })
  const { fields: opFields, append: appendOp, remove: removeOp } = useFieldArray({ control: form.control, name: "operations" })
  const { fields: outFields, append: appendOut, remove: removeOut } = useFieldArray({ control: form.control, name: "outsourced" })
  const { fields: boqFields, append: appendBOQ, remove: removeBOQ } = useFieldArray({ control: form.control, name: "boq" })

  const handleProductSelect = (id: string) => {
    const p = products.find(prod => prod.id === id)
    setSelectedProduct(p)
    form.setValue("itemMasterId", id)
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      if (editId) {
        await updateManufacturingSheet(editId, values)
        toast.success("Manufacturing Sheet updated successfully")
      } else {
        await createManufacturingSheet(values)
        toast.success("Manufacturing Sheet created successfully")
      }
      setOpen(false)
      form.reset()
      router.refresh()
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Manufacturing Sheet")
    }
  }

  const inputStyle = "w-full rounded-2xl h-11 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs shadow-sm"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button>Create Sheet</Button>}
      </DialogTrigger>
      <DialogContent className="p-0 border-0 max-w-[1200px] w-[98vw] bg-white shadow-2xl rounded-[3.5rem] overflow-hidden">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-[90vh] max-h-[1000px]">
            {/* HEADER - BRANDED GRADIENT */}
            <div className="pl-12 pr-12 py-10 bg-gradient-to-br from-[#17686F] to-[#07292A] text-white flex items-center justify-between z-30 relative overflow-hidden">
              {/* BACKGROUND DECORATION */}
              <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white/5 blur-[80px] rounded-full -translate-y-1/2 translate-x-1/2" />
              
              <div className="flex items-center gap-6 relative z-10">
                <div className="h-16 w-16 rounded-[2rem] bg-white/10 backdrop-blur-md text-white flex items-center justify-center border border-white/20 shadow-2xl">
                  <FileSpreadsheet className="h-8 w-8 text-white" />
                </div>
                <div>
                  <DialogTitle className="text-3xl font-black text-white tracking-tighter">
                    {editId ? `Sheet: ${watched.sheetNumber}` : "Create Manufacturing Sheet"}
                  </DialogTitle>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90 bg-white/10 px-4 py-1.5 rounded-full border border-white/20 backdrop-blur-sm">
                      Revision {watched.revision}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-white/30" />
                    <span className="text-[10px] font-bold text-white/60 uppercase tracking-widest">
                        {watched.isBoughtProduct ? "Bought Product" : "Manufactured In-House"}
                    </span>
                  </div>
                </div>
              </div>

              {/* SHEET NUMBER PREVIEW - FLOATING NEUMORPHIC */}
              <div className="bg-white/10 backdrop-blur-xl pl-10 pr-2 py-2 rounded-[2rem] flex items-center gap-10 border border-white/10 shadow-2xl relative z-10">
                <div className="flex flex-col items-end">
                  <span className="text-[9px] font-black uppercase tracking-widest text-white/40">Reference Code</span>
                  <span className="text-2xl font-black tracking-tighter text-white font-mono leading-none mt-1">{watched.sheetNumber || "MSHT-XXX"}</span>
                </div>
                <div className="h-14 w-14 rounded-2xl bg-white text-[#17686F] flex items-center justify-center shadow-2xl">
                  <Settings2 className="h-7 w-7" />
                </div>
              </div>
            </div>

            {/* MAIN CONTENT AREA */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-12 space-y-16 bg-slate-50/50">
              
              {/* STEP 1: PRODUCT SELECTION & INFO */}
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm">01</div>
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Target Product Specifications</h3>
                    </div>
                    {!editId && (
                        <div className="flex items-center gap-4 bg-white p-1 rounded-2xl border border-slate-100">
                            <button 
                                type="button" 
                                onClick={() => form.setValue("isBoughtProduct", false)}
                                className={cn(
                                    "px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all",
                                    !watched.isBoughtProduct ? "bg-[#17686F] text-white shadow-lg" : "text-slate-400 hover:text-[#17686F]"
                                )}
                            >Manufactured</button>
                            <button 
                                type="button" 
                                onClick={() => form.setValue("isBoughtProduct", true)}
                                className={cn(
                                    "px-6 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all",
                                    watched.isBoughtProduct ? "bg-emerald-600 text-white shadow-lg" : "text-slate-400 hover:text-emerald-600"
                                )}
                            >Bought Product</button>
                        </div>
                    )}
                </div>

                <div className="grid grid-cols-12 gap-8">
                    <div className="col-span-12 lg:col-span-4 space-y-4">
                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Select Product Code</label>
                        <Select onValueChange={handleProductSelect} value={watched.itemMasterId} disabled={!!editId}>
                            <FormControl>
                                <SelectTrigger className={inputStyle}>
                                    <SelectValue placeholder="Search Product Code..." />
                                </SelectTrigger>
                            </FormControl>
                            <SelectContent className="bg-white border-slate-100 rounded-2xl max-h-[300px] shadow-2xl">
                                {products.map(p => (
                                    <SelectItem key={p.id} value={p.id} className="font-mono text-xs">{p.itemCode} - {p.description}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    {selectedProduct && (
                        <div className="col-span-12 lg:col-span-8 bg-white p-8 rounded-3xl border border-slate-100 shadow-sm grid grid-cols-4 gap-8 animate-in fade-in slide-in-from-left-4 duration-500">
                             <div className="flex flex-col gap-1">
                                <span className="text-[9px] font-black uppercase text-slate-400">Category</span>
                                <span className="text-sm font-black text-[#17686F]">{selectedProduct.category || 'N/A'}</span>
                             </div>
                             <div className="flex flex-col gap-1">
                                <span className="text-[9px] font-black uppercase text-slate-400">Drawing N° / REV</span>
                                <span className="text-sm font-black text-[#1D3534]">{selectedProduct.drawingNo || 'N/A'} <Badge className="ml-2 bg-slate-100 text-slate-500 border-0">V{selectedProduct.revision}</Badge></span>
                             </div>
                             <div className="flex flex-col gap-1">
                                <span className="text-[9px] font-black uppercase text-slate-400">Est. Cost & Price</span>
                                <span className="text-xs font-black text-[#1D3534]">AED {selectedProduct.totalCost} / {selectedProduct.sellingPrice}</span>
                             </div>
                             <div className="flex flex-col gap-1">
                                <span className="text-[9px] font-black uppercase text-slate-400">Lead Time</span>
                                <span className="text-sm font-black text-emerald-600">{selectedProduct.leadTime || 'Not Set'}</span>
                             </div>
                             <div className="col-span-4 border-t border-slate-50 pt-4 flex flex-col gap-1">
                                <span className="text-[9px] font-black uppercase text-slate-400">Description</span>
                                <span className="text-xs font-bold text-slate-500 leading-relaxed">{selectedProduct.description}</span>
                             </div>
                        </div>
                    )}
                </div>
              </div>

              {!watched.isBoughtProduct && (
                  <div className="space-y-12 animate-in fade-in duration-700">
                      {/* SUB-ASSEMBLIES */}
                      <div className="space-y-6">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <History className="h-5 w-5 text-[#17686F]" />
                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Sub-Assembly References</h3>
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => appendSub({ referenceDrawingNo: "", revision: 0, details: "" })} className="rounded-xl h-10 border-slate-200 text-[#17686F] font-black uppercase text-[9px] tracking-widest px-5 gap-2 hover:bg-[#17686F]/5">
                                <Plus className="h-3.5 w-3.5" /> Add Assembly
                            </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                            {subFields.map((field, index) => (
                                <div key={field.id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm grid grid-cols-12 gap-6 items-end group">
                                    <div className="col-span-4 space-y-1.5">
                                        <label className="text-[9px] font-black uppercase text-slate-400">Reference Dwg N°</label>
                                        <input {...form.register(`subAssemblies.${index}.referenceDrawingNo`)} className={inputStyle} placeholder="D-..." />
                                    </div>
                                    <div className="col-span-2 space-y-1.5">
                                        <label className="text-[9px] font-black uppercase text-slate-400">REV</label>
                                        <input type="number" {...form.register(`subAssemblies.${index}.revision`, { valueAsNumber: true })} className={inputStyle} />
                                    </div>
                                    <div className="col-span-5 space-y-1.5">
                                        <label className="text-[9px] font-black uppercase text-slate-400">Details</label>
                                        <input {...form.register(`subAssemblies.${index}.details`)} className={inputStyle} placeholder="PURCHASED, GALVANIZED, etc." />
                                    </div>
                                    <div className="col-span-1 text-right">
                                        <Button type="button" variant="ghost" size="icon" onClick={() => removeSub(index)} className="h-11 w-11 text-slate-200 hover:text-rose-500 rounded-xl">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                      </div>

                      {/* OPERATIONS */}
                      <div className="space-y-6">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <Settings2 className="h-5 w-5 text-[#17686F]" />
                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Manufacturing Operation List</h3>
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => appendOp({ stepNo: opFields.length + 1, operation: "", machineId: "", unit: "h", qtyPerUnit: 1 })} className="rounded-xl h-10 border-slate-200 text-[#17686F] font-black uppercase text-[9px] tracking-widest px-5 gap-2 hover:bg-[#17686F]/5">
                                <Plus className="h-3.5 w-3.5" /> Add Operation
                            </Button>
                        </div>
                        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm">
                            <table className="w-full text-left">
                                <thead className="bg-slate-50 border-b border-slate-100">
                                    <tr>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Step</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Operation</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Machine ID</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Unit</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Qty</th>
                                        <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Details</th>
                                        <th className="px-6 py-4 w-10"></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {opFields.map((field, index) => (
                                        <tr key={field.id} className="border-b border-slate-50 last:border-0 group">
                                            <td className="px-6 py-3"><input type="number" {...form.register(`operations.${index}.stepNo`, { valueAsNumber: true })} className={`${inputStyle} h-9 w-16 text-center`} /></td>
                                            <td className="px-6 py-3"><input {...form.register(`operations.${index}.operation`)} className={`${inputStyle} h-9 min-w-[150px]`} placeholder="LASER CUTTING..." /></td>
                                            <td className="px-6 py-3"><input {...form.register(`operations.${index}.machineId`)} className={`${inputStyle} h-9 w-24`} placeholder="LSR-..." /></td>
                                            <td className="px-6 py-3"><input {...form.register(`operations.${index}.unit`)} className={`${inputStyle} h-9 w-16 text-center`} /></td>
                                            <td className="px-6 py-3"><input type="number" step="0.1" {...form.register(`operations.${index}.qtyPerUnit`, { valueAsNumber: true })} className={`${inputStyle} h-9 w-20 text-center`} /></td>
                                            <td className="px-6 py-3"><input {...form.register(`operations.${index}.details`)} className={`${inputStyle} h-9`} placeholder="As per DXF..." /></td>
                                            <td className="px-6 py-3 text-right">
                                                <Button type="button" variant="ghost" size="icon" onClick={() => removeOp(index)} className="h-8 w-8 text-slate-200 hover:text-rose-500">
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                      </div>

                      {/* OUTSOURCED */}
                      <div className="space-y-6">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-3">
                                <Truck className="h-5 w-5 text-[#17686F]" />
                                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Outsourced Operations</h3>
                            </div>
                            <Button type="button" variant="outline" size="sm" onClick={() => appendOut({ stepNo: outFields.length + 1, itemMasterId: "", serviceType: "", details: "" })} className="rounded-xl h-10 border-slate-200 text-[#17686F] font-black uppercase text-[9px] tracking-widest px-5 gap-2 hover:bg-[#17686F]/5">
                                <Plus className="h-3.5 w-3.5" /> Add Service
                            </Button>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                             {outFields.map((field, index) => (
                                <div key={field.id} className="bg-[#1D3534] p-6 rounded-2xl border border-white/10 shadow-xl grid grid-cols-12 gap-6 items-end group relative">
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500/50" />
                                    <div className="col-span-1 space-y-1.5 text-white/40">
                                        <label className="text-[9px] font-black uppercase tracking-widest">Step</label>
                                        <input type="number" {...form.register(`outsourced.${index}.stepNo`, { valueAsNumber: true })} className="w-full bg-white/5 border-0 rounded-lg h-10 text-white font-mono font-bold text-center" />
                                    </div>
                                    <div className="col-span-4 space-y-1.5">
                                        <label className="text-[9px] font-black uppercase tracking-widest text-white/40">Select Service Code</label>
                                        <FormField
                                            control={form.control}
                                            name={`outsourced.${index}.itemMasterId`}
                                            render={({ field }) => (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="w-full bg-white/5 border-0 rounded-lg h-10 text-white font-mono text-[10px]">
                                                            <SelectValue placeholder="SRV-..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent className="bg-[#1D3534] border-white/10 text-white rounded-2xl shadow-2xl">
                                                        {services.map(s => (
                                                            <SelectItem key={s.id} value={s.id}>
                                                                {s.itemCode} - {s.description}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                    </div>
                                    <div className="col-span-2 space-y-1.5 text-white/40">
                                        <label className="text-[9px] font-black uppercase tracking-widest">Service Type</label>
                                        <input {...form.register(`outsourced.${index}.serviceType`)} className="w-full bg-white/5 border-0 rounded-lg h-10 text-white font-bold px-4" placeholder="COATING..." />
                                    </div>
                                    <div className="col-span-4 space-y-1.5 text-white/40">
                                        <label className="text-[9px] font-black uppercase tracking-widest">Add Details</label>
                                        <input {...form.register(`outsourced.${index}.details`)} className="w-full bg-white/5 border-0 rounded-lg h-10 text-white font-medium px-4" placeholder="Supplier, spec..." />
                                    </div>
                                    <div className="col-span-1 text-right">
                                        <Button type="button" variant="ghost" size="icon" onClick={() => removeOut(index)} className="h-10 w-10 text-white/20 hover:text-rose-400">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>
                             ))}
                        </div>
                      </div>
                  </div>
              )}

              {/* BOQ - SHOWS FOR BOTH TYPES */}
              <div className="space-y-6">
                <div className="flex items-center justify-between px-2">
                    <div className="flex items-center gap-3">
                        <Box className="h-5 w-5 text-[#17686F]" />
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Bill of Quantities (BOQ)</h3>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={() => appendBOQ({ family: "MAT", itemMasterId: "", qty: 1, details: "" })} className="rounded-xl h-10 border-slate-200 text-[#17686F] font-black uppercase text-[9px] tracking-widest px-5 gap-2 hover:bg-[#17686F]/5">
                        <Plus className="h-3.5 w-3.5" /> Add Requirement
                    </Button>
                </div>
                <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-100">
                            <tr>
                                <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Family</th>
                                <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Item Code</th>
                                <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Description</th>
                                <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Qty</th>
                                <th className="px-6 py-4 text-[9px] font-black uppercase text-slate-400">Details</th>
                                <th className="px-6 py-4 w-10"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {boqFields.map((field, index) => (
                                <tr key={field.id} className="border-b border-slate-50 last:border-0 group">
                                    <td className="px-6 py-3">
                                        <FormField
                                            control={form.control}
                                            name={`boq.${index}.family`}
                                            render={({ field }) => (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="h-9 w-32 rounded-lg border-slate-100 text-[10px] font-bold">
                                                            <SelectValue placeholder="Family" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent className="bg-white rounded-2xl shadow-2xl">
                                                        <SelectItem value="MAT">MATERIAL</SelectItem>
                                                        <SelectItem value="MAP">MANUFACTURED</SelectItem>
                                                        <SelectItem value="PSI">PURCHASED (PSI)</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                    </td>
                                    <td className="px-6 py-3">
                                        <FormField
                                            control={form.control}
                                            name={`boq.${index}.itemMasterId`}
                                            render={({ field }) => (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="h-9 min-w-[150px] rounded-lg border-slate-100 font-mono text-[10px] font-bold">
                                                            <SelectValue placeholder="Code..." />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent className="bg-white border-slate-100 rounded-2xl max-h-[250px] shadow-2xl">
                                                        {allMaterials
                                                            .filter(m => m.family === form.watch(`boq.${index}.family`))
                                                            .map(m => (
                                                                <SelectItem key={m.id} value={m.id} className="font-mono text-xs">
                                                                    {m.itemCode}
                                                                </SelectItem>
                                                            ))}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                    </td>
                                    <td className="px-6 py-3">
                                        <div className="text-[10px] font-bold text-slate-400 max-w-[200px] truncate">
                                            {allMaterials.find(m => m.id === form.watch(`boq.${index}.itemMasterId`))?.description || '---'}
                                        </div>
                                    </td>
                                    <td className="px-6 py-3"><input type="number" step="0.01" {...form.register(`boq.${index}.qty`, { valueAsNumber: true })} className={`${inputStyle} h-9 w-20 text-center`} /></td>
                                    <td className="px-6 py-3"><input {...form.register(`boq.${index}.details`)} className={`${inputStyle} h-9`} placeholder="Supplier, note..." /></td>
                                    <td className="px-6 py-3 text-right">
                                        <Button type="button" variant="ghost" size="icon" onClick={() => removeBOQ(index)} className="h-8 w-8 text-slate-200 hover:text-rose-500">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
              </div>
            </div>

            {/* ACTIVITY TIMELINE HISTORY (Collapsible - Default Closed to preserve form input space) */}
            {editId && (
              <div className="px-12 py-4 bg-slate-50 border-t border-slate-100">
                <details className="group rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
                  <summary className="px-6 py-4 cursor-pointer flex items-center justify-between font-black text-xs uppercase tracking-widest text-[#1D3534] hover:bg-slate-50 transition-colors select-none">
                    <span className="flex items-center gap-2">
                      <History className="h-4 w-4 text-[#17686F]" />
                      Sheet Change History & Activity Timeline
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 group-open:rotate-180 transition-transform">▼</span>
                  </summary>
                  <div className="p-6 border-t border-slate-100 bg-white max-h-60 overflow-y-auto">
                    <ActivityTimeline entityId={editId} />
                  </div>
                </details>
              </div>
            )}

            {/* FOOTER ACTIONS */}
            <div className="px-12 py-10 bg-white border-t border-slate-100 flex items-center justify-between z-30 shadow-[0_-20px_50px_-20px_rgba(0,0,0,0.05)]">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-14 px-8 text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-2xl transition-all">Discard Changes</Button>
              
              <div className="flex items-center gap-4">
                {editId && (
                   <>
                    <Button 
                        type="button" 
                        variant="outline"
                        onClick={async () => {
                            const fullSheet = await getManufacturingSheet(editId)
                            if (fullSheet) exportManufacturingSheetPDF(fullSheet)
                        }}
                        className="h-14 px-8 rounded-2xl border-slate-200 text-emerald-600 font-black uppercase text-[11px] tracking-[0.2em] gap-3 hover:bg-emerald-50 transition-all"
                    >
                        <FileText className="h-4 w-4" /> Download PDF
                    </Button>
                    <Button 
                        type="button" 
                        variant="outline"
                        onClick={() => {
                            const nextRev = (watched.revision ?? 0) + 1
                            form.setValue("revision", nextRev)
                            toast.info(`Preparing Revision ${nextRev}. Previous will be marked obsolete.`)
                        }}
                        className="h-14 px-8 rounded-2xl border-slate-200 text-[#17686F] font-black uppercase text-[11px] tracking-[0.2em] gap-3 hover:bg-slate-50 transition-all"
                    >
                        <History className="h-4 w-4" /> New Revision
                    </Button>
                   </>
                )}
                <Button type="submit" className="h-16 px-12 rounded-2xl bg-[#17686F] hover:bg-[#07292A] text-white font-black uppercase text-[11px] tracking-[0.3em] shadow-2xl shadow-[#17686F]/30 transition-all flex items-center gap-4 border-0">
                  <CheckCircle2 className="h-5 w-5" /> 
                  {editId ? "Update Engineering Sheet" : "Commit Engineering Sheet"}
                </Button>
              </div>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
