"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Pencil, Trash2, CheckCircle2, PackagePlus, ListChecks, Info, Upload, Loader2, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { updateItemMaster, getItemMaster } from "@/app/actions/item-master"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

const formSchema = z.object({
  itemCode: z.string().min(1, "Required"),
  drawingNo: z.string().optional(),
  revision: z.coerce.number(),
  description: z.string().optional(),
  unit: z.string().min(1, "Required"),
  type: z.string().min(1, "Required"),
  pdfUrl: z.string().optional(),
  totalCost: z.coerce.number(),
  sellingPrice: z.coerce.number().min(0.01, "Required"),
  boqItems: z.array(z.object({
    qty: z.coerce.number().min(1),
    materialDescription: z.string().min(1),
    cost: z.coerce.number(),
    stockCode: z.string().optional(),
    additionalInfo: z.string().optional()
  })).min(1, "At least one material is required"),
  operations: z.array(z.object({
    stepNo: z.coerce.number(),
    process: z.string(),
    processCode: z.string().optional(),
    processDetails: z.string().optional(),
    cost: z.coerce.number()
  }))
}).superRefine((data, ctx) => {
  if (data.type !== "Trading") {
    if (data.operations.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "At least one operation is required for this type",
        path: ["operations"]
      })
    } else {
      data.operations.forEach((op, index) => {
        if (!op.process || op.process.trim() === "") {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Process is required",
            path: ["operations", index, "process"]
          })
        }
      })
    }
  }
})

export function EditItemDialog({ itemId, itemCode }: { itemId: string, itemCode: string }) {
  const [open, setOpen] = React.useState(false)
  const [isLoading, setIsLoading] = React.useState(false)
  const router = useRouter()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      itemCode: itemCode || "",
      drawingNo: "",
      revision: 0,
      description: "",
      unit: "",
      type: "",
      pdfUrl: "",
      totalCost: 0,
      sellingPrice: 0,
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
            itemCode: data.itemCode,
            drawingNo: data.drawingNo || "",
            revision: data.revision || 0,
            description: data.description || "",
            unit: data.unit || "",
            type: data.type || "",
            pdfUrl: data.pdfUrl || "",
            totalCost: data.totalCost || 0,
            sellingPrice: Number(data.sellingPrice) || 0,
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
        }
        setIsLoading(false)
      })
    }
  }, [open, itemId, form])

  const { fields: boqFields, append: appendBOQ, remove: removeBOQ } = useFieldArray({
    control: form.control,
    name: "boqItems"
  })

  const { fields: opFields, append: appendOP, remove: removeOP } = useFieldArray({
    control: form.control,
    name: "operations"
  })

  const watchedBOQ = useWatch({ control: form.control, name: "boqItems" })
  const watchedOP = useWatch({ control: form.control, name: "operations" })
  const watchedType = useWatch({ control: form.control, name: "type" })

  const materialCost = React.useMemo(() => 
    (watchedBOQ || []).reduce((acc, item) => acc + (Number(item?.cost) || 0), 0)
  , [watchedBOQ])

  const opCost = React.useMemo(() => 
    (watchedOP || []).reduce((acc, item) => acc + (Number(item?.cost) || 0), 0)
  , [watchedOP])

  const totalCalculated = materialCost + opCost

  React.useEffect(() => {
    form.setValue("totalCost", totalCalculated)
  }, [totalCalculated, form])

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await updateItemMaster(itemId, values)
      toast.success("Item Master updated successfully")
      setOpen(false)
      router.refresh()
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to update Item Master")
    }
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      form.setValue("pdfUrl", file.name)
      toast.success(`PDF selected: ${file.name}`)
    }
  }

  const watchedPdf = useWatch({ control: form.control, name: "pdfUrl" })
  const inputStyle = "w-full min-w-0 rounded-xl h-11 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs shadow-sm focus:outline-none"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-300 hover:text-[#17686F] hover:bg-[#17686F]/5">
           <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="p-0 border-0 max-w-[1000px] w-[95vw] bg-white shadow-2xl rounded-[2.5rem] overflow-hidden">
        {isLoading ? (
          <div className="h-[400px] flex flex-col items-center justify-center gap-4">
             <Loader2 className="h-8 w-8 animate-spin text-[#17686F]" />
             <p className="text-xs font-bold uppercase tracking-widest text-[#17686F] animate-pulse">Retrieving Blueprint Data...</p>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-[90vh] max-h-[850px]">
              {/* HEADER */}
              <div className="px-10 pt-7 pb-6 border-b border-slate-50 flex items-start justify-between bg-[#F8F9FA]/80 backdrop-blur-md shrink-0 z-20">
                <div className="flex items-center gap-4 mt-2">
                  <div className="h-10 w-10 rounded-xl bg-[#17686F] text-white flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                     <Pencil className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-2xl font-black tracking-tight text-[#1D3534]">Edit Item Master</DialogTitle>
                    <div className="flex items-center gap-2 mt-0.5">
                       <Info className="h-3 w-3 text-slate-400" />
                       <p className="text-[9px] font-bold uppercase tracking-widest text-[#17686F]">Update Manufacturing Specifications</p>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-col items-end gap-3">
                   <div className="flex items-center gap-4">
                   <div className="w-36">
                      <FormField
                        control={form.control}
                        name="unit"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value || undefined}>
                                <SelectTrigger className={`w-full bg-white border border-slate-100 rounded-xl h-11 text-[10px] font-black uppercase tracking-widest text-[#1D3534] shadow-sm ${!field.value ? "text-slate-400" : ""}`}>
                                  <SelectValue placeholder="Unit" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border border-slate-100 rounded-xl shadow-2xl py-1 z-[200]">
                                  <SelectItem value="NOS" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">NOS</SelectItem>
                                  <SelectItem value="KG" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">KG</SelectItem>
                                  <SelectItem value="LTR" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">LTR</SelectItem>
                                  <SelectItem value="MTRS" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">MTRS</SelectItem>
                                  <SelectItem value="PCS" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">PCS</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                          </FormItem>
                        )}
                      />
                   </div>
                   <div className="w-40">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <Select onValueChange={field.onChange} value={field.value || undefined}>
                                <SelectTrigger className={`w-full bg-white border border-slate-100 rounded-xl h-11 text-[10px] font-black uppercase tracking-widest text-[#1D3534] shadow-sm ${!field.value ? "text-slate-400" : ""}`}>
                                  <SelectValue placeholder="Type" />
                                </SelectTrigger>
                                <SelectContent className="bg-white border border-slate-100 rounded-xl shadow-2xl py-1 z-[200]">
                                  <SelectItem value="Trading" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">Trading</SelectItem>
                                  <SelectItem value="Manufacture" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">Manufacture</SelectItem>
                                  <SelectItem value="Services" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">Services</SelectItem>
                                </SelectContent>
                              </Select>
                            </FormControl>
                          </FormItem>
                        )}
                      />
                   </div>

                    <div className="bg-white px-6 py-4 rounded-xl border border-slate-50 shadow-sm text-right ml-2 min-w-[200px]">
                       <span className="text-[9px] font-black uppercase tracking-widest block text-slate-400 mb-0.5 whitespace-nowrap">Estimated Total Cost</span>
                       <div className="text-2xl font-black text-[#1D3534] tracking-tighter leading-none">AED {totalCalculated.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                    </div>
                   </div>

                   <div className="bg-white w-full rounded-xl border border-slate-50 shadow-sm flex items-center justify-between px-6 py-3.5 relative overflow-hidden group focus-within:ring-2 ring-[#008F72]/20 transition-all">
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#008F72] transition-colors" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 whitespace-nowrap">Selling Price (AED)</span>
                      <FormField
                        control={form.control}
                        name="sellingPrice"
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormControl>
                              <input
                                type="number"
                                step="0.01"
                                {...field}
                                onChange={e => field.onChange(Number(e.target.value))}
                                placeholder="0.00"
                                className="text-xl font-black text-[#008F72] tracking-tighter leading-none w-full bg-transparent text-right focus:outline-none placeholder:text-[#008F72]/20"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                   </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-10">
                  <div className="grid grid-cols-12 gap-6">
                     <div className="col-span-3 space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1">Item Code</label>
                        <FormField
                          control={form.control}
                          name="itemCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormControl>
                                <Input {...field} readOnly className={`${inputStyle} bg-[#F8F9FA] cursor-not-allowed`} />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                      <div className="col-span-3 space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Drawing No</label>
                        <FormField control={form.control} name="drawingNo" render={({ field }) => (
                          <input {...field} className={inputStyle} placeholder="DOCREF-001" />
                        )} />
                      </div>
                      <div className="col-span-2 space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">REV</label>
                        <FormField control={form.control} name="revision" render={({ field }) => (
                          <input type="number" {...field} className={inputStyle} onChange={e => field.onChange(Number(e.target.value))} />
                        )} />
                      </div>
                      <div className="col-span-3 space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Description</label>
                        <FormField control={form.control} name="description" render={({ field }) => (
                          <input {...field} className={inputStyle} placeholder="Item Name..." />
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
                           {watchedPdf ? (
                             <span className="text-[8px] truncate max-w-full font-black text-[#008F72]">{watchedPdf}</span>
                           ) : (
                             <Upload className="h-4 w-4" />
                           )}
                        </Button>
                      </div>
                  </div>

                  {/* BOQ */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black uppercase tracking-[0.2em] text-[#1D3534] flex items-center gap-2">
                        <PackagePlus className="h-4 w-4 text-[#17686F]" /> Bill of Quantity
                      </h3>
                      <Button type="button" variant="outline" size="sm" onClick={() => appendBOQ({ qty: 1, materialDescription: "", cost: 0, stockCode: "", additionalInfo: "" })} className="rounded-lg h-9 text-[10px] font-bold uppercase tracking-widest border-slate-100 shadow-sm">
                        <Plus className="h-3 w-3 mr-2" /> Add Material
                      </Button>
                    </div>
                    <div className="space-y-3">
                      {boqFields.map((field, index) => (
                        <div key={field.id} className="grid grid-cols-12 gap-3 items-end bg-[#F8F9FA]/50 p-4 rounded-2xl border border-slate-50">
                          <div className="col-span-1 space-y-1.5">
                            <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Qty</label>
                            <input type="number" {...form.register(`boqItems.${index}.qty`, { valueAsNumber: true })} className={inputStyle} />
                          </div>
                          <div className="col-span-4 space-y-1.5">
                            <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Material Description</label>
                            <input {...form.register(`boqItems.${index}.materialDescription`)} className={inputStyle} />
                          </div>
                          <div className="col-span-2 space-y-1.5">
                            <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Cost (AED)</label>
                            <input type="number" step="0.01" {...form.register(`boqItems.${index}.cost`, { valueAsNumber: true })} className={inputStyle} />
                          </div>
                          <div className="col-span-2 space-y-1.5">
                            <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Stock</label>
                            <input {...form.register(`boqItems.${index}.stockCode`)} className={inputStyle} />
                          </div>
                          <div className="col-span-2 space-y-1.5">
                            <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Info</label>
                            <input {...form.register(`boqItems.${index}.additionalInfo`)} className={inputStyle} />
                          </div>
                          <div className="col-span-1">
                            <Button type="button" variant="ghost" size="icon" onClick={() => removeBOQ(index)} className="h-11 w-11 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* OPERATIONS */}
                  {watchedType !== "Trading" && (
                    <div className="space-y-4">
                       <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black uppercase tracking-[0.2em] text-[#1D3534] flex items-center gap-2">
                          <ListChecks className="h-4 w-4 text-[#17686F]" /> {watchedType === "Services" ? "Activity List" : "Operation List"}
                        </h3>
                        <Button type="button" variant="outline" size="sm" onClick={() => appendOP({ stepNo: opFields.length + 1, process: "", processCode: "", processDetails: "", cost: 0 })} className="rounded-lg h-9 text-[10px] font-bold uppercase tracking-widest border-slate-100 shadow-sm">
                          <Plus className="h-3 w-3 mr-2" /> Add Step
                        </Button>
                      </div>
                      <div className="space-y-3">
                        {opFields.map((field, index) => (
                          <div key={field.id} className="grid grid-cols-12 gap-3 items-end bg-[#17686F]/5 p-4 rounded-2xl border border-[#17686F]/10">
                            <div className="col-span-1 space-y-1.5">
                              <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Step</label>
                              <input type="number" {...form.register(`operations.${index}.stepNo`, { valueAsNumber: true })} className={inputStyle} />
                            </div>
                            <div className="col-span-4 space-y-1.5">
                              <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Process</label>
                              <FormField
                                control={form.control}
                                name={`operations.${index}.process`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Select onValueChange={field.onChange} value={field.value || ""}>
                                        <SelectTrigger className={inputStyle}>
                                          <SelectValue placeholder="Select Process..." />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl z-[200]">
                                          <SelectItem value="Laser Cutting" className="text-xs font-bold">Laser Cutting</SelectItem>
                                          <SelectItem value="Bending" className="text-xs font-bold">Bending</SelectItem>
                                          <SelectItem value="Welding" className="text-xs font-bold">Welding</SelectItem>
                                          <SelectItem value="Delivery" className="text-xs font-bold">Delivery</SelectItem>
                                          <SelectItem value="Consulting" className="text-xs font-bold">Consulting</SelectItem>
                                          <SelectItem value="Design" className="text-xs font-bold">Design</SelectItem>
                                          <SelectItem value="Installation" className="text-xs font-bold">Installation</SelectItem>
                                          <SelectItem value="Maintenance" className="text-xs font-bold">Maintenance</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </FormControl>
                                  </FormItem>
                                )}
                              />
                            </div>
                            <div className="col-span-4 space-y-1.5">
                              <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Details</label>
                              <input {...form.register(`operations.${index}.processDetails`)} className={inputStyle} />
                            </div>
                            <div className="col-span-2 space-y-1.5">
                              <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Cost (AED)</label>
                              <input type="number" step="0.01" {...form.register(`operations.${index}.cost`, { valueAsNumber: true })} className={inputStyle} />
                            </div>
                            <div className="col-span-1">
                              <Button type="button" variant="ghost" size="icon" onClick={() => removeOP(index)} className="h-11 w-11 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              <div className="px-10 pt-6 pb-12 bg-white border-t border-slate-100 grid grid-cols-2 gap-6 shrink-0 z-20">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-14 font-bold uppercase text-[11px] tracking-widest text-slate-300 hover:text-[#2D3436]">Discard Changes</Button>
                <Button type="submit" className="h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 border-0 gap-3">
                  <CheckCircle2 className="h-5 w-5" /> Update Item Master
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}
