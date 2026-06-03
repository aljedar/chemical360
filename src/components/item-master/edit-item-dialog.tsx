"use client"

import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Pencil, 
  Trash2, 
  CheckCircle2, 
  PackagePlus, 
  ListChecks, 
  Info, 
  Upload, 
  Loader2, 
  Plus,
  ArrowRight,
  ShieldCheck,
  TrendingUp,
  Package,
  Box,
  Layers,
  Check, 
  ChevronsUpDown
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { updateItemMaster, getItemMaster, getPreviewCode } from "@/app/actions/item-master"
import { getAllClients } from "@/app/actions/client"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { ITEM_HIERARCHY, UNITS, GRADES } from "@/lib/constants/item-definitions"
import { ItemFamily } from "@/lib/services/item-id-service"

const FAMILIES = [
  { value: 'MAT', label: 'Material' },
  { value: 'MAP', label: 'Manufactured Product' },
  { value: 'PSI', label: 'Purchased Standard Item' },
  { value: 'CON', label: 'Consumable' },
  { value: 'SRV', label: 'Service' },
  { value: 'EQP', label: 'Equipment' },
]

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
  isNonSellable: z.boolean().default(false),
  pdfUrl: z.string().optional(),
  leadTime: z.string().optional(),
  additionalInfo: z.any().optional(),
  boqItems: z.array(z.object({
    qty: z.coerce.number().min(1),
    materialDescription: z.string().min(1),
    cost: z.coerce.number(),
    stockCode: z.string().optional(),
    additionalInfo: z.string().optional()
  })).optional(),
  operations: z.array(z.object({
    stepNo: z.coerce.number(),
    process: z.string(),
    processCode: z.string().optional(),
    processDetails: z.string().optional(),
    cost: z.coerce.number()
  })).optional()
})

export function EditItemDialog({ itemId, itemCode: initialCode }: { itemId: string, itemCode: string }) {
  const [open, setOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const [previewCode, setPreviewCode] = React.useState(initialCode)
  const router = useRouter()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      family: "",
      category: "",
      type: "",
      itemCode: initialCode || "",
      unit: "PCS",
      description: "",
      totalCost: 0,
      sellingPrice: 0,
      leadTime: "",
      overhead: 0,
      revision: 0,
      boqItems: [],
      operations: []
    }
  })

  // Fetch full item data on open
  React.useEffect(() => {
    if (open) {
      setIsLoading(true)
      getItemMaster(itemId).then(data => {
        if (data) {
          form.reset({
            family: data.family || "",
            category: data.category || "",
            type: data.type || "",
            itemCode: data.itemCode,
            unit: data.unit || "PCS",
            grade: data.grade || "",
            thickness: data.thickness || "",
            standard: data.standard || "",
            drawingNo: data.drawingNo || "",
            revision: data.revision || 0,
            description: data.description || "",
            clientName: data.clientName || "",
            overhead: Number(data.overhead) || 0,
            constructionCode: data.constructionCode || "",
            totalCost: Number(data.totalCost) || 0,
            sellingPrice: Number(data.sellingPrice) || 0,
            isNonSellable: data.isNonSellable || false,
            leadTime: data.leadTime || "",
            pdfUrl: data.pdfUrl || "",
            additionalInfo: data.additionalInfo,
            boqItems: data.boqItems.map(b => ({
              qty: b.qty,
              materialDescription: b.materialDescription,
              cost: Number(b.cost),
              stockCode: b.stockCode || "",
              additionalInfo: b.additionalInfo || ""
            })),
            operations: data.operations.map(o => ({
              stepNo: o.stepNo,
              process: o.process,
              processCode: o.processCode || "",
              processDetails: o.processDetails || "",
              cost: Number(o.cost)
            }))
          })
          setPreviewCode(data.itemCode)
        }
        setIsLoading(false)
      })
    }
  }, [open, itemId, form])

  const watched = useWatch({ control: form.control })
  const [clients, setClients] = React.useState<{id: string, name: string}[]>([])
  const [clientOpen, setClientOpen] = React.useState(false)

  React.useEffect(() => {
    async function loadClients() {
      const data = await getAllClients()
      setClients(data)
    }
    loadClients()
  }, [])

  // Auto calculation logic will be handled by onChange events
  const totalCost = watched.totalCost || 0
  const sellingPrice = watched.sellingPrice || 0
  const overhead = watched.overhead || 0

  // Code Preview Logic
  React.useEffect(() => {
    const { family, category, type, grade, thickness, drawingNo } = watched
    if (family && category && open && !isLoading) {
      getPreviewCode({ 
        family: family as ItemFamily, 
        category, 
        type, 
        grade, 
        thickness, 
        drawingNo 
      }).then(code => {
        setPreviewCode(code)
        if (code !== watched.itemCode) {
          form.setValue("itemCode", code)
        }
      })
    }
  }, [watched.family, watched.category, watched.type, watched.grade, watched.thickness, watched.drawingNo, form, open, isLoading])



  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await updateItemMaster(itemId, values as any)
      toast.success("Item Master updated successfully")
      setOpen(false)
      router.refresh()
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to update Item Master")
    }
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const formData = new FormData()
      formData.append("file", file)
      
      const toastId = toast.loading("Uploading blueprint...")
      try {
        const { uploadFile } = await import("@/app/actions/upload")
        const url = await uploadFile(formData)
        form.setValue("pdfUrl", url)
        toast.success("Blueprint uploaded successfully", { id: toastId })
      } catch (err: any) {
        toast.error("Upload failed. Ensure Blob Token is configured.", { id: toastId })
        console.error(err)
      }
    }
  }

  const currentFamilyInfo = ITEM_HIERARCHY[watched.family as keyof typeof ITEM_HIERARCHY]
  const categories = currentFamilyInfo ? Object.keys(currentFamilyInfo.categories) : []
  const types = (watched.category && currentFamilyInfo) 
    ? ((currentFamilyInfo.categories as any)[watched.category] || [])
    : []

  const inputStyle = "w-full min-w-0 rounded-xl h-11 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs shadow-sm focus:outline-none"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-300 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
           <Pencil className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="p-0 border-0 max-w-[1100px] w-[95vw] bg-[#F8F9FA] shadow-2xl rounded-[3rem] overflow-hidden">
        {isLoading ? (
          <div className="h-[600px] flex flex-col items-center justify-center gap-4">
             <Loader2 className="h-8 w-8 animate-spin text-[#17686F]" />
             <p className="text-xs font-bold uppercase tracking-widest text-[#17686F] animate-pulse">Retrieving Blueprint Data...</p>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-[90vh] max-h-[900px]">
               <div className="pl-12 pr-24 py-8 bg-white border-b border-slate-100 flex items-center justify-between z-30">
                  <div className="flex items-center gap-5">
                      <div className="h-14 w-14 rounded-2xl bg-[#17686F] text-white flex items-center justify-center shadow-xl shadow-[#17686F]/20">
                          <Package className="h-7 w-7" />
                      </div>
                      <div>
                          <DialogTitle className="text-2xl font-black text-[#1D3534] tracking-tight">Edit Item Master</DialogTitle>
                          <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F] bg-[#17686F]/5 px-3 py-1 rounded-full border border-[#17686F]/10">
                                  {watched.family || 'Family'}
                              </span>
                              <ArrowRight className="h-3 w-3 text-slate-300" />
                              <span className="text-[10px] font-bold text-slate-400 capitalize">{watched.category || 'Category'}</span>
                          </div>
                      </div>
                  </div>

                   <div className="bg-gradient-to-r from-[#17686F] to-[#008F72] px-6 py-2.5 rounded-2xl border border-white/10 text-right shadow-lg">
                       <div className="flex flex-col">
                           <span className="text-[9px] font-black uppercase tracking-widest text-white/70">System Code Preview</span>
                           <span className="text-xl font-black tracking-tighter text-white font-mono">{previewCode || watched.itemCode}</span>
                       </div>
                   </div>
               </div>

               <div className="flex-1 overflow-y-auto custom-scrollbar p-12 space-y-12">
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
                                  <FormItem><Select onValueChange={field.onChange} value={field.value} disabled={!watched.family}><FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Component Category..." /></SelectTrigger></FormControl><SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select><FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" /></FormItem>
                              </FormItem>
                          )} />

                          <FormField control={form.control} name="type" render={({ field }) => (
                              <FormItem>
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Type</label>
                                  <FormItem><Select onValueChange={field.onChange} value={field.value} disabled={!watched.category}><FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Technical Type..." /></SelectTrigger></FormControl><SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">{types.map((t: any) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select><FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" /></FormItem>
                              </FormItem>
                          )} />
                      </div>
                  </div>

                  {watched.family && (
                      <div className="space-y-8 animate-in fade-in slide-in-from-top-4 duration-500">
                          <div className="flex items-center gap-3">
                              <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 font-black text-sm">02</div>
                              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534]">Engineering & Physical Specs</h3>
                          </div>

                          <div className="bg-white p-10 rounded-[2.5rem] border border-slate-100 shadow-sm grid grid-cols-12 gap-8">
                               {watched.family === 'MAT' && (
                                  <>
                                      <div className="col-span-4 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Grade</label>
                                          <FormField control={form.control} name="grade" render={({ field }) => {
                                              if (watched.category === 'Coating') {
                                                  let options: string[] = []
                                                  if (watched.type === 'Primer' || watched.type === 'Paint') options = GRADES.COATING_PRM_PNT
                                                  else if (watched.type === 'Abrasive') options = GRADES.COATING_ABR
                                                  else if (watched.type === 'Additive') options = GRADES.COATING_ADD
                                                  
                                                  return (
                                                    <FormItem>
                                                        <Select onValueChange={field.onChange} value={field.value}>
                                                            <FormControl>
                                                                <SelectTrigger className={inputStyle}>
                                                                    <SelectValue placeholder="Grade..." />
                                                                </SelectTrigger>
                                                            </FormControl>
                                                            <SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">
                                                                {options.map((o: any) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                                                            </SelectContent>
                                                        </Select>
                                                        <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                                    </FormItem>
                                                  )
                                              }
                                              return (
                                                  <FormItem>
                                                    <FormControl><Input {...field} list="edit-grades-list" className={inputStyle} placeholder="e.g. AISI 304..." value={field.value || ''} /></FormControl>
                                                    <datalist id="edit-grades-list">
                                                      {GRADES.MAT.map(g => <option key={g} value={g} />)}
                                                    </datalist>
                                                    <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                                  </FormItem>
                                              )
                                          }} />
                                      </div>
                                      {watched.category !== 'Coating' && (
                                          <div className="col-span-4 space-y-2">
                                              <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Thickness / Dim</label>
                                              <FormField control={form.control} name="thickness" render={({ field }) => (
                                                <FormItem>
                                                    <FormControl><Input {...field} className={inputStyle} placeholder="e.g. 2mm, M20..." value={field.value || ''} /></FormControl>
                                                    <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                                </FormItem>
                                              )} />
                                          </div>
                                      )}
                                      <div className="col-span-4 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Ref Standard</label>
                                          <FormField control={form.control} name="standard" render={({ field }) => (
                                            <FormItem>
                                                <FormControl><Input {...field} className={inputStyle} placeholder="e.g. ASTM, DIN, ISO..." /></FormControl>
                                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                            </FormItem>
                                        )} />
                                      </div>
                                  </>
                               )}

                               {watched.family === 'MAP' && (
                                  <>
                                      <div className="col-span-4 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Drawing Number</label>
                                          <FormField control={form.control} name="drawingNo" render={({ field }) => (
                                            <FormItem>
                                                <FormControl><Input {...field} className={inputStyle} placeholder="DWG-..." /></FormControl>
                                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                            </FormItem>
                                          )} />
                                      </div>
                                      <div className="col-span-2 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">REV</label>
                                          <FormField control={form.control} name="revision" render={({ field }) => (
                                              <FormItem>
                                                <FormControl><Input type="number" {...field} className={inputStyle} onChange={e => field.onChange(Number(e.target.value))} /></FormControl>
                                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                              </FormItem>
                                          )} />
                                      </div>
                                      <div className="col-span-6 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Construction Code</label>
                                          <FormField control={form.control} name="constructionCode" render={({ field }) => (
                                            <FormItem>
                                                <FormControl><Input {...field} className={inputStyle} placeholder="EN, ISO, JIS, etc." /></FormControl>
                                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                            </FormItem>
                                        )} />
                                      </div>
                                      <div className="col-span-8 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Client / Company Name</label>
                                        <FormField control={form.control} name="clientName" render={({ field }) => (
                                            <Popover open={clientOpen} onOpenChange={setClientOpen}>
                                              <PopoverTrigger asChild>
                                                <FormControl>
                                                  <Button
                                                    variant="outline"
                                                    role="combobox"
                                                    aria-expanded={clientOpen}
                                                    className={`${inputStyle} justify-between font-normal`}
                                                  >
                                                    {field.value
                                                      ? clients.find((client) => client.name === field.value)?.name || field.value
                                                      : "Select client..."}
                                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                                  </Button>
                                                </FormControl>
                                              </PopoverTrigger>
                                              <PopoverContent className="w-[300px] p-0 rounded-xl shadow-2xl border-slate-100 bg-white z-[9999]" align="start">
                                                <Command>
                                                  <CommandInput placeholder="Search clients..." />
                                                  <CommandList>
                                                    <CommandEmpty>No client found.</CommandEmpty>
                                                    <CommandGroup>
                                                      {clients.map((client) => (
                                                        <CommandItem
                                                          key={client.id}
                                                          value={client.name}
                                                          onSelect={(currentValue) => {
                                                            field.onChange(currentValue)
                                                            setClientOpen(false)
                                                          }}
                                                        >
                                                          <Check
                                                            className={`mr-2 h-4 w-4 ${
                                                              field.value === client.name ? "opacity-100" : "opacity-0"
                                                            }`}
                                                          />
                                                          {client.name}
                                                        </CommandItem>
                                                      ))}
                                                    </CommandGroup>
                                                  </CommandList>
                                                </Command>
                                              </PopoverContent>
                                            </Popover>
                                        )} />
                                      </div>
                                      <div className="col-span-4 space-y-2">
                                          <label className="text-[10px] font-black uppercase tracking-widest text-emerald-600 ml-1">Overhead (%)</label>
                                        <FormField control={form.control} name="overhead" render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <div className="relative">
                                                        <TrendingUp className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500" />
                                                        <Input type="number" {...field} className={`${inputStyle} pl-12 text-emerald-700`} onChange={e => {
                                                            const newOverhead = Number(e.target.value)
                                                            field.onChange(newOverhead)
                                                            if (watched.family === 'MAP') {
                                                                const currentCost = form.getValues('totalCost') || 0
                                                                if (currentCost > 0) {
                                                                    const newPrice = currentCost * (1 + (newOverhead / 100))
                                                                    form.setValue('sellingPrice', Number(newPrice.toFixed(2)))
                                                                }
                                                            }
                                                        }} />
                                                    </div>
                                                </FormControl>
                                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                            </FormItem>
                                        )} />
                                      </div>
                                  </>
                               )}

                               <div className="col-span-11 space-y-2">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Technical Item Description</label>
                                  <FormField control={form.control} name="description" render={({ field }) => (
                                      <FormItem>
                                          <FormControl><Textarea {...field} className={`${inputStyle} h-14 text-sm resize-none pt-4`} placeholder="Detailed technical nomenclature..." /></FormControl>
                                          <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                      </FormItem>
                                  )} />
                               </div>

                               <div className="col-span-1 space-y-2">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">PDF</label>
                                  <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf" />
                                  <Button 
                                    type="button" 
                                    variant="outline" 
                                    onClick={() => fileInputRef.current?.click()}
                                    className={`${inputStyle} px-3 text-slate-400 border-dashed border-slate-300 w-full group overflow-hidden relative`}
                                  >
                                    {watched.pdfUrl ? (
                                      <span className="text-[8px] truncate max-w-full font-black text-[#008F72]">{watched.pdfUrl}</span>
                                    ) : (
                                      <Upload className="h-4 w-4" />
                                    )}
                                  </Button>
                               </div>

                               <div className="col-span-2 space-y-2">
                                  <label className="text-[8px] font-black uppercase tracking-wider text-slate-400 ml-1 whitespace-nowrap">Unit</label>
                                  <FormField control={form.control} name="unit" render={({ field }) => (
                                    <FormItem>
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Unit..." /></SelectTrigger></FormControl>
                                            <SelectContent className="bg-white rounded-xl shadow-2xl">{UNITS.map(u => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
                                        </Select>
                                        <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                    </FormItem>
                                  )} />
                               </div>

                               <div className="col-span-3 space-y-2">
                                  <label className="text-[8px] font-black uppercase tracking-wider text-slate-400 ml-1 whitespace-nowrap">AVG PURCHASE COST (AED)</label>
                                <FormField control={form.control} name="totalCost" render={({ field }) => (
                                    <FormItem>
                                        <FormControl>
                                            <Input type="number" {...field} disabled={['PSI', 'CON', 'SRV', 'EQP'].includes(watched.family || '')} className={`${inputStyle} ${['PSI', 'CON', 'SRV', 'EQP'].includes(watched.family || '') ? 'bg-slate-50 cursor-not-allowed' : ''}`} onChange={e => {
                                                const newCost = Number(e.target.value)
                                                field.onChange(newCost)
                                                if (watched.family === 'MAP' && newCost > 0) {
                                                    const currentOverhead = form.getValues('overhead') || 0
                                                    const currentPrice = form.getValues('sellingPrice') || 0
                                                    if (currentOverhead !== 0) {
                                                        const newPrice = newCost * (1 + (currentOverhead / 100))
                                                        form.setValue('sellingPrice', Number(newPrice.toFixed(2)))
                                                    } else if (currentPrice > 0) {
                                                        const newOverhead = ((currentPrice - newCost) / newCost) * 100
                                                        form.setValue('overhead', Number(newOverhead.toFixed(2)))
                                                    }
                                                }
                                            }} />
                                        </FormControl>
                                        <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                    </FormItem>
                                )} />
                               </div>
                               
                               <div className="col-span-3 space-y-2 mt-6">
                                  <FormField control={form.control} name="isNonSellable" render={({ field }) => (
                                      <div className="flex items-center space-x-2 p-2 px-3 rounded-xl border border-slate-200 bg-white h-11 shadow-sm">
                                        <input type="checkbox" id="edit-non-sellable" className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600" checked={field.value} onChange={field.onChange} />
                                        <label htmlFor="edit-non-sellable" className="text-[8px] font-black uppercase tracking-wider text-slate-500 cursor-pointer whitespace-nowrap">Non Sellable</label>
                                      </div>
                                  )} />
                               </div>

                               <div className="col-span-4 space-y-2">
                                  <label className="text-[8px] font-black uppercase tracking-wider text-slate-400 ml-1 whitespace-nowrap">Target Selling Price</label>
                                <FormField control={form.control} name="sellingPrice" render={({ field }) => (
                                    <FormItem>
                                        <FormControl>
                                            <Input type="number" {...field} disabled={watched.isNonSellable || ['PSI', 'CON', 'SRV', 'EQP'].includes(watched.family || '')} className={`${inputStyle} ${(watched.isNonSellable || ['PSI', 'CON', 'SRV', 'EQP'].includes(watched.family || '')) ? 'bg-slate-50 cursor-not-allowed' : ''}`} onChange={e => {
                                                const newPrice = Number(e.target.value)
                                                field.onChange(newPrice)
                                                if (watched.family === 'MAP') {
                                                    const currentCost = form.getValues('totalCost') || 0
                                                    if (currentCost > 0) {
                                                        const newOverhead = ((newPrice - currentCost) / currentCost) * 100
                                                        form.setValue('overhead', Number(newOverhead.toFixed(2)))
                                                    }
                                                }
                                            }} />
                                        </FormControl>
                                        <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                    </FormItem>
                                )} />
                               </div>

                               <div className="col-span-12 space-y-2">
                                  <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Estimated Lead Time</label>
                                  <FormField control={form.control} name="leadTime" render={({ field }) => (
                                    <FormItem>
                                        <FormControl><Input {...field} className={inputStyle} placeholder="e.g. 2-3 weeks, 10 working days..." /></FormControl>
                                        <FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" />
                                    </FormItem>
                                  )} />
                               </div>
                          </div>


                      </div>
                  )}
               </div>

               {/* FOOTER ACTIONS */}
               <div className="px-12 py-10 bg-white border-t border-slate-50 flex items-center justify-between z-30">
                  <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-14 px-8 text-[11px] font-black uppercase tracking-[0.2em] text-slate-300 hover:text-slate-500 hover:bg-slate-50 rounded-2xl">Discard Changes</Button>
                  
                  <div className="flex items-center gap-4">
                      <div className="hidden md:flex flex-col items-end mr-4">
                          <span className="text-[9px] font-bold uppercase text-slate-400">Estimated Total Cost</span>
                          <span className="text-lg font-black text-[#1D3534]">AED {(watched.totalCost || 0).toLocaleString()}</span>
                      </div>
                      <Button type="submit" className="h-16 px-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-black uppercase text-[11px] tracking-[0.3em] shadow-2xl shadow-[#17686F]/30 transition-all flex items-center gap-4 border-0">
                          <CheckCircle2 className="h-5 w-5" /> 
                          Update Master Entry
                      </Button>
                  </div>
               </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}
