"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Plus, 
  Trash2, 
  CheckCircle2, 
  PackagePlus, 
  Info, 
  Upload, 
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Settings2,
  Box,
  Layers
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createItemMaster, getPreviewCode } from "@/app/actions/item-master"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { ITEM_HIERARCHY, UNITS, GRADES } from "@/lib/constants/item-definitions"
import { ItemFamily } from "@/lib/services/item-id-service"

const formSchema = z.object({
  family: z.string().min(1, "Required"),
  category: z.string().min(1, "Required"),
  type: z.string().min(1, "Required"),
  itemCode: z.string().min(1, "Required"),
  unit: z.string().min(1, "Required"),
  grade: z.string().optional(),
  thickness: z.string().optional(),
  standard: z.string().optional(),
  drawingNo: z.string().optional(),
  revision: z.coerce.number().default(0),
  description: z.string().min(1, "Required"),
  clientName: z.string().optional(),
  overhead: z.coerce.number().default(0),
  constructionCode: z.string().optional(),
  totalCost: z.coerce.number().default(0),
  sellingPrice: z.coerce.number().default(0),
  additionalInfo: z.record(z.string()).optional(),
  boqItems: z.array(z.object({
    qty: z.coerce.number().min(1),
    materialDescription: z.string().min(1),
    cost: z.coerce.number(),
    stockCode: z.string().optional()
  })).optional(),
  operations: z.array(z.object({
    stepNo: z.coerce.number(),
    process: z.string(),
    cost: z.coerce.number()
  })).optional()
})

const FAMILIES = [
  { value: 'MAT', label: 'Material' },
  { value: 'MAP', label: 'Manufactured Product' },
  { value: 'PSI', label: 'Purchased Standard Item' },
  { value: 'CON', label: 'Consumable' },
  { value: 'SRV', label: 'Service' },
  { value: 'EQP', label: 'Equipment' },
]

export function NewItemDialog({ defaultFamily, customTrigger }: { defaultFamily?: ItemFamily, customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()
  const [previewCode, setPreviewCode] = React.useState("")

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      family: defaultFamily || "",
      category: "",
      type: "",
      itemCode: "PENDING-GENERATION",
      unit: "PCS",
      description: "",
      totalCost: 0,
      sellingPrice: 0,
      overhead: 0,
      revision: 0,
    }
  })

  // Set default family if prop changes
  React.useEffect(() => {
    if (defaultFamily) form.setValue("family", defaultFamily)
  }, [defaultFamily, form])

  const watched = useWatch({ control: form.control })

  // Code Preview Logic
  React.useEffect(() => {
    const { family, category, type, grade, thickness, drawingNo } = watched
    if (family && category) {
      getPreviewCode({ 
        family: family as ItemFamily, 
        category, 
        type, 
        grade, 
        thickness, 
        drawingNo 
      }).then(code => {
        setPreviewCode(code)
        form.setValue("itemCode", code)
      })
    }
  }, [watched.family, watched.category, watched.type, watched.grade, watched.thickness, watched.drawingNo, form])

  const { fields: boqFields, append: appendBOQ, remove: removeBOQ } = useFieldArray({
    control: form.control,
    name: "boqItems"
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await createItemMaster(values as any)
      toast.success("Item Master created successfully")
      setOpen(false)
      form.reset()
      router.refresh()
    } catch (err: any) {
      toast.error("Failed to create Item Master")
    }
  }

  const currentFamilyInfo = ITEM_HIERARCHY[watched.family as keyof typeof ITEM_HIERARCHY]
  const categories = currentFamilyInfo ? Object.keys(currentFamilyInfo.categories) : []
  const types = (watched.category && currentFamilyInfo) 
    ? (currentFamilyInfo.categories as any)[watched.category] 
    : []

  const inputStyle = "w-full min-w-0 rounded-xl h-11 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs shadow-sm focus:outline-none"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button>Add Item Master</Button>}
      </DialogTrigger>
      <DialogContent className="p-0 border-0 max-w-[1100px] w-[95vw] bg-[#F8F9FA] shadow-2xl rounded-[3rem] overflow-hidden">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-[90vh] max-h-[900px]">
             {/* TOP BAR / PREVIEW */}
             <div className="px-12 py-8 bg-white border-b border-slate-100 flex items-center justify-between z-30">
                <div className="flex items-center gap-5">
                    <div className="h-14 w-14 rounded-2xl bg-[#17686F] text-white flex items-center justify-center shadow-xl shadow-[#17686F]/20">
                        <PackagePlus className="h-7 w-7" />
                    </div>
                    <div>
                        <DialogTitle className="text-2xl font-black text-[#1D3534] tracking-tight">Technical Data Entry</DialogTitle>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F] bg-[#17686F]/5 px-3 py-1 rounded-full border border-[#17686F]/10">
                                {watched.family || 'Select Family'}
                            </span>
                            <ArrowRight className="h-3 w-3 text-slate-300" />
                            <span className="text-[10px] font-bold text-slate-400 capitalize">{watched.category || '---'}</span>
                        </div>
                    </div>
                </div>

                {/* GENERATED CODE PREVIEW */}
                <div className="bg-[#1D3534] pl-8 pr-1.5 py-1.5 rounded-2xl flex items-center gap-8 shadow-2xl border border-white/10 group transition-all hover:scale-[1.02]">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-black uppercase tracking-widest text-[#17686F]/80">System Code Preview</span>
                        <span className="text-xl font-black tracking-tighter text-white font-mono">{previewCode || "MAT-XX-XXXX-000"}</span>
                    </div>
                    <div className="h-12 w-12 rounded-xl bg-white/10 flex items-center justify-center text-[#17686F]">
                        <ShieldCheck className="h-6 w-6" />
                    </div>
                </div>
             </div>

             {/* MAIN CONTENT AREA */}
             <div className="flex-1 overflow-y-auto custom-scrollbar p-12 space-y-12">
                
                {/* STEP 1: CLASSIFICATION */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm">01</div>
                        <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Primary Classification</h3>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-6">
                        <FormField control={form.control} name="family" render={({ field }) => (
                            <FormItem>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Family</label>
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                        <SelectTrigger className={inputStyle}>
                                            <SelectValue placeholder="Target Family..." />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">
                                        {FAMILIES.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="category" render={({ field }) => (
                            <FormItem>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Category</label>
                                <Select onValueChange={field.onChange} value={field.value} disabled={!watched.family}>
                                    <FormControl>
                                        <SelectTrigger className={inputStyle}>
                                            <SelectValue placeholder="Component Category..." />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">
                                        {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />

                        <FormField control={form.control} name="type" render={({ field }) => (
                            <FormItem>
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Type</label>
                                <Select onValueChange={field.onChange} value={field.value} disabled={!watched.category}>
                                    <FormControl>
                                        <SelectTrigger className={inputStyle}>
                                            <SelectValue placeholder="Technical Type..." />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">
                                        {types.map((t: any) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </FormItem>
                        )} />
                    </div>
                </div>

                {/* STEP 2: TECHNICAL SPECS */}
                {watched.family && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
                        <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm">02</div>
                            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Engineering & Physical Specs</h3>
                        </div>

                        <div className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-sm grid grid-cols-12 gap-8">
                             {/* DYNAMIC FIELDS PER FAMILY */}
                             {watched.family === 'MAT' && (
                                <>
                                    <div className="col-span-4 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Grade</label>
                                        <FormField control={form.control} name="grade" render={({ field }) => (
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Material Grade..." /></SelectTrigger></FormControl>
                                                <SelectContent className="bg-white rounded-xl shadow-2xl">{GRADES.MAT.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                                            </Select>
                                        )} />
                                    </div>
                                    <div className="col-span-4 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Thickness / Dim</label>
                                        <FormField control={form.control} name="thickness" render={({ field }) => (
                                            <Input {...field} className={inputStyle} placeholder="e.g. 2mm, M20..." />
                                        )} />
                                    </div>
                                    <div className="col-span-4 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Ref Standard</label>
                                        <FormField control={form.control} name="standard" render={({ field }) => (
                                            <Input {...field} className={inputStyle} placeholder="EN 10025-2, etc." />
                                        )} />
                                    </div>
                                </>
                             )}

                             {watched.family === 'MAP' && (
                                <>
                                    <div className="col-span-4 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Drawing Number</label>
                                        <FormField control={form.control} name="drawingNo" render={({ field }) => (
                                            <Input {...field} className={inputStyle} placeholder="DWG-..." />
                                        )} />
                                    </div>
                                    <div className="col-span-2 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">REV</label>
                                        <FormField control={form.control} name="revision" render={({ field }) => (
                                            <Input type="number" {...field} className={inputStyle} onChange={e => field.onChange(Number(e.target.value))} />
                                        )} />
                                    </div>
                                    <div className="col-span-6 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Construction Code</label>
                                        <FormField control={form.control} name="constructionCode" render={({ field }) => (
                                            <Input {...field} className={inputStyle} placeholder="EN, ISO, JIS, etc." />
                                        )} />
                                    </div>
                                    <div className="col-span-8 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Client / Company Name</label>
                                        <FormField control={form.control} name="clientName" render={({ field }) => (
                                            <Input {...field} className={inputStyle} placeholder="Commercial Client Name..." />
                                        )} />
                                    </div>
                                    <div className="col-span-4 space-y-2">
                                        <label className="text-[10px] font-black uppercase tracking-widest text-emerald-600 ml-1">Overhead (%)</label>
                                        <FormField control={form.control} name="overhead" render={({ field }) => (
                                            <div className="relative">
                                                <TrendingUp className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                                                <Input type="number" {...field} className={`${inputStyle} pl-12 text-emerald-700`} onChange={e => field.onChange(Number(e.target.value))} />
                                            </div>
                                        )} />
                                    </div>
                                </>
                             )}

                             <div className="col-span-12 space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Technical Item Description</label>
                                <FormField control={form.control} name="description" render={({ field }) => (
                                    <Input {...field} className={`${inputStyle} h-14 text-sm`} placeholder="Detailed technical nomenclature..." />
                                )} />
                             </div>

                             <div className="col-span-3 space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Measurement Unit</label>
                                <FormField control={form.control} name="unit" render={({ field }) => (
                                    <Select onValueChange={field.onChange} value={field.value}>
                                        <FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Unit..." /></SelectTrigger></FormControl>
                                        <SelectContent className="bg-white rounded-xl shadow-2xl">{UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                                    </Select>
                                )} />
                             </div>

                             <div className="col-span-4 space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Avg Purchase Cost (AED)</label>
                                <FormField control={form.control} name="totalCost" render={({ field }) => (
                                    <Input type="number" {...field} className={inputStyle} onChange={e => field.onChange(Number(e.target.value))} />
                                )} />
                             </div>

                             <div className="col-span-5 space-y-2">
                                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Target Selling Price (AED)</label>
                                <FormField control={form.control} name="sellingPrice" render={({ field }) => (
                                    <Input type="number" {...field} className={inputStyle} onChange={e => field.onChange(Number(e.target.value))} />
                                )} />
                             </div>
                        </div>
                    </div>
                )}
             </div>

             {/* FOOTER ACTIONS */}
             <div className="px-12 py-10 bg-white border-t border-slate-50 flex items-center justify-between z-30">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-14 px-8 text-[11px] font-black uppercase tracking-[0.2em] text-slate-300 hover:text-slate-500 hover:bg-slate-50 rounded-2xl">Discard Component</Button>
                
                <div className="flex items-center gap-4">
                    <div className="hidden md:flex flex-col items-end mr-4">
                        <span className="text-[9px] font-bold uppercase text-slate-400">Total Valuation</span>
                        <span className="text-lg font-black text-[#1D3534]">AED {(watched.sellingPrice || 0).toLocaleString()}</span>
                    </div>
                    <Button type="submit" className="h-16 px-12 rounded-2xl bg-[#17686F] hover:bg-[#1D3534] text-white font-black uppercase text-[11px] tracking-[0.3em] shadow-2xl shadow-[#17686F]/30 transition-all flex items-center gap-4 border-0">
                        <CheckCircle2 className="h-5 w-5" /> 
                        Save Master Entry
                    </Button>
                </div>
             </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
