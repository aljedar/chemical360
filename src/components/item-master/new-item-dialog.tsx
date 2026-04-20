"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Plus, Trash2, CheckCircle2, PackagePlus, ListChecks, Info, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createItemMaster, getNextItemCode } from "@/app/actions/item-master"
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

export function NewItemDialog({ customTrigger }: { customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()
  const fileInputRef = React.useRef<HTMLInputElement>(null)

  const form = useForm<z.infer<typeof formSchema>>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      itemCode: "",
      drawingNo: "",
      revision: 0,
      description: "",
      unit: "",
      type: "",
      pdfUrl: "",
      totalCost: 0,
      sellingPrice: 0,
      boqItems: [{ qty: 1, materialDescription: "", cost: 0, stockCode: "", additionalInfo: "" }],
      operations: [{ stepNo: 1, process: "", processCode: "", processDetails: "", cost: 0 }]
    }
  })

  React.useEffect(() => {
    if (open) {
      getNextItemCode().then(code => {
        form.setValue("itemCode", code)
      })
    }
  }, [open, form])

  const { fields: boqFields, append: appendBOQ, remove: removeBOQ } = useFieldArray({
    control: form.control,
    name: "boqItems"
  })

  const { fields: opFields, append: appendOP, remove: removeOP } = useFieldArray({
    control: form.control,
    name: "operations"
  })

  // Watch fields to calculate costs and show/hide sections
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await createItemMaster(values as any)
      toast.success("Item Master created successfully")
      setOpen(false)
      form.reset()
      router.refresh()
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to create Item Master")
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const onInvalid = (errors: any) => {
    console.log("Validation Errors:", errors)
    toast.error("Please fill in all mandatory fields correctly.")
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
        {customTrigger || <Button>Add Item Master</Button>}
      </DialogTrigger>
      <DialogContent className="p-0 border-0 max-w-[1000px] w-[95vw] bg-white shadow-2xl rounded-[2.5rem] overflow-hidden">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="flex flex-col h-[90vh] max-h-[850px]">
            {/* HEADER */}
          <div className="px-10 pt-7 pb-6 border-b border-slate-50 flex items-start justify-between bg-[#F8F9FA]/80 backdrop-blur-md shrink-0 z-20">
            <div className="flex items-center gap-4 mt-2">
              <div className="h-10 w-10 rounded-xl bg-[#17686F] text-white flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                 <PackagePlus className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-2xl font-black tracking-tight text-[#1D3534]">New Item Master</DialogTitle>
                <div className="flex items-center gap-2 mt-0.5">
                   <Info className="h-3 w-3 text-slate-400" />
                   <p className="text-[9px] font-bold uppercase tracking-widest text-[#17686F]">Manufacturing Blueprint Entry</p>
                </div>
              </div>
            </div>
            
            {/* ADDED: Unit & Type Dropdowns & Costs */}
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
                              <SelectValue placeholder={<span className="flex items-center gap-1 whitespace-nowrap">Select Unit <span className="text-rose-500 text-sm leading-none mt-1">*</span></span>} />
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
                        <FormMessage className="text-[9px] font-bold text-rose-500 mt-1 uppercase tracking-tighter" />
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
                              <SelectValue placeholder={<span className="flex items-center gap-1 whitespace-nowrap">Select Type <span className="text-rose-500 text-sm leading-none mt-1">*</span></span>} />
                            </SelectTrigger>
                            <SelectContent className="bg-white border border-slate-100 rounded-xl shadow-2xl py-1 z-[200]">
                              <SelectItem value="Trading" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">Trading</SelectItem>
                              <SelectItem value="Manufacture" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">Manufacture</SelectItem>
                              <SelectItem value="Services" className="text-xs font-bold px-4 py-2 hover:bg-[#17686F]/5 cursor-pointer">Services</SelectItem>
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FormMessage className="text-[9px] font-bold text-rose-500 mt-1 uppercase tracking-tighter" />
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
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 whitespace-nowrap">Selling Price (AED) <span className="text-rose-500 text-sm leading-none ml-0.5">*</span></span>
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
                        <FormMessage className="text-[9px] font-bold text-rose-500 text-right uppercase tracking-tighter" />
                      </FormItem>
                    )}
                  />
               </div>
            </div>
          </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-10 space-y-10">
                {/* BASIC INFO */}
                <div className="grid grid-cols-12 gap-6">
                   <div className="col-span-3 space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1 flex items-center gap-0.5">Item Code <span className="text-rose-500 text-sm leading-none mt-0.5">*</span></label>
                    <FormField
                      control={form.control}
                      name="itemCode"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Input 
                              {...field} 
                              readOnly 
                              placeholder="ITC001" 
                              className={`${inputStyle} bg-[#F8F9FA] cursor-not-allowed`}
                            />
                          </FormControl>
                          <FormMessage className="text-[9px] font-bold text-rose-500 uppercase tracking-tighter" />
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
                    <label className="text-[10px] font-black uppercase tracking-widest text-[#17686F] ml-1 flex items-center justify-between">
                       PDF
                       {watchedPdf && <CheckCircle2 className="h-2.5 w-2.5 text-[#008F72]" />}
                    </label>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileChange} 
                      className="hidden" 
                      accept=".pdf"
                    />
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={() => fileInputRef.current?.click()}
                      className={`${inputStyle} px-3 ${watchedPdf ? "text-[#008F72] border-[#008F72]/30 bg-[#008F72]/5" : "text-slate-400 border-dashed border-slate-300"} w-full group overflow-hidden relative`}
                    >
                       {watchedPdf ? (
                         <span className="text-[8px] truncate max-w-full font-black">{watchedPdf}</span>
                       ) : (
                         <Upload className="h-4 w-4 group-hover:scale-110 transition-transform" />
                       )}
                    </Button>
                  </div>
                </div>

                {/* BOQ SECTION */}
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
                          <FormField
                            control={form.control}
                            name={`boqItems.${index}.qty`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <input type="number" {...field} onChange={e => field.onChange(Number(e.target.value))} className={inputStyle} />
                                </FormControl>
                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase" />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-4 space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Material Description</label>
                          <FormField
                            control={form.control}
                            name={`boqItems.${index}.materialDescription`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <input {...field} className={inputStyle} placeholder="SHEET 1500 x 3000..." />
                                </FormControl>
                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase" />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Cost (AED)</label>
                          <input type="number" {...form.register(`boqItems.${index}.cost`, { valueAsNumber: true })} className={inputStyle} placeholder="0.00" />
                        </div>
                        <div className="col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1" title="Stock code">Stock</label>
                          <input {...form.register(`boqItems.${index}.stockCode`)} className={inputStyle} placeholder="SKU-..." />
                        </div>
                        <div className="col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Info</label>
                          <input {...form.register(`boqItems.${index}.additionalInfo`)} className={inputStyle} placeholder="..." />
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

                {/* OPERATION SECTION */}
                {watchedType !== "Trading" && (
                  <div className="space-y-4">
                     <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black uppercase tracking-[0.2em] text-[#1D3534] flex items-center gap-2">
                        <ListChecks className="h-4 w-4 text-[#17686F]" /> {watchedType === "Services" ? "Activity List" : "Operation List"}
                      </h3>
                      <Button type="button" variant="outline" size="sm" onClick={() => appendOP({ stepNo: opFields.length + 1, process: "", processCode: "", processDetails: "", cost: 0 })} className="rounded-lg h-9 text-[10px] font-bold uppercase tracking-widest border-slate-100 shadow-sm">
                        <Plus className="h-3 w-3 mr-2" /> {watchedType === "Services" ? "Add Activity" : "Add Step"}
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
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1">{watchedType === "Services" ? "Activity" : "Process"}</label>
                          <FormField
                            control={form.control}
                            name={`operations.${index}.process`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Select onValueChange={field.onChange} value={field.value || ""}>
                                    <SelectTrigger className={`${inputStyle} appearance-none`}>
                                      <SelectValue placeholder={`Select ${watchedType === "Services" ? "Activity" : "Process"}...`} />
                                    </SelectTrigger>
                                    <SelectContent className="bg-white border border-slate-100 rounded-xl shadow-2xl shadow-slate-200/50 py-1 z-[200]">
                                      {watchedType === "Services" ? (
                                        <>
                                          <SelectItem value="Consulting" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Consulting</SelectItem>
                                          <SelectItem value="Design" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Design</SelectItem>
                                          <SelectItem value="Installation" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Installation</SelectItem>
                                          <SelectItem value="Maintenance" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Maintenance</SelectItem>
                                        </>
                                      ) : (
                                        <>
                                          <SelectItem value="Laser Cutting" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Laser Cutting</SelectItem>
                                          <SelectItem value="Bending" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Bending</SelectItem>
                                          <SelectItem value="Welding" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Welding</SelectItem>
                                          <SelectItem value="Delivery" className="px-4 py-3 text-xs font-bold text-[#1D3534] hover:bg-[#17686F]/5 focus:bg-[#17686F]/10 focus:text-[#17686F] cursor-pointer rounded-lg mx-1 transition-colors">Delivery</SelectItem>
                                        </>
                                      )}
                                    </SelectContent>
                                  </Select>
                                </FormControl>
                                <FormMessage className="text-[8px] font-bold text-rose-500 uppercase" />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="col-span-4 space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Details</label>
                          <input {...form.register(`operations.${index}.processDetails`)} className={inputStyle} placeholder="Enter details..." />
                        </div>
                        <div className="col-span-2 space-y-1.5">
                          <label className="text-[9px] font-black uppercase text-slate-400 ml-1">Cost (AED)</label>
                          <input type="number" step="0.01" {...form.register(`operations.${index}.cost`, { valueAsNumber: true })} className={inputStyle} placeholder="0.00" />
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

              {/* FOOTER */}
              <div className="px-10 pt-6 pb-12 bg-white border-t border-slate-100 grid grid-cols-2 gap-6 shrink-0 z-20">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-14 font-bold uppercase text-[11px] tracking-widest text-slate-300 hover:text-[#2D3436]">Discard Draft</Button>
                <Button type="submit" className="h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 border-0 gap-3">
                  <CheckCircle2 className="h-5 w-5" /> Save Item Master
                </Button>
              </div>
            </form>
          </Form>
      </DialogContent>
    </Dialog>
  )
}
