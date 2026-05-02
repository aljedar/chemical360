"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { createQuotation } from "@/app/actions/quotation"
import { Plus, Trash2, CheckCircle2, PackagePlus, Info } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import { Form, FormField } from "@/components/ui/form"

export interface ItemMaster {
  itemCode: string
  description: string | null
  drawingNo: string | null
  revision: number
  sellingPrice: number
}

export interface QuotationItem {
  itemCode: string
  name: string
  spec?: string
  qty: number
  unitPrice: number
}

const formatCurrency = (val: number | string) => {
  if (val === undefined || val === null || val === "") return ""
  const num = typeof val === "string" ? parseFloat(val.replace(/,/g, "")) : val
  if (isNaN(num)) return ""
  return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

const parseCurrency = (val: string) => {
  return parseFloat(val.replace(/,/g, "")) || 0
}

// Inline dropdown using pure HTML — no overflow clipping issues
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
      style={{
        position: "absolute",
        top: "calc(100% + 4px)",
        left: 0,
        minWidth: "260px",
        zIndex: 9999,
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
        overflow: "hidden",
      }}
    >
      {items.map((item, i) => (
        <div
          key={i}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onSelect(i)}
          style={{
            padding: "10px 16px",
            cursor: "pointer",
            borderBottom: i < items.length - 1 ? "1px solid #f8fafc" : "none",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = "rgba(23,104,111,0.08)" }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "#fff" }}
        >
          <span style={{ fontSize: "11px", fontWeight: 900, color: "#1D3534", fontFamily: "monospace" }}>
            {item.primary}
            {item.accent && <span style={{ color: "#17686F", marginLeft: "8px" }}>{item.accent}</span>}
          </span>
          <span style={{ fontSize: "9px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            {item.secondary}
          </span>
        </div>
      ))}
    </div>
  )
}

export function QuotationForm({ 
  enquiryId, 
  initialItems,
  itemMasters = []
}: { 
  enquiryId: string, 
  initialItems?: any[],
  itemMasters?: ItemMaster[]
}) {
  const router = useRouter()
  const [activeSuggestion, setActiveSuggestion] = React.useState<{index: number, type: 'code' | 'name' | 'drawing'} | null>(null)
  
  const formSchema = React.useMemo(() => z.object({
    enquiryId: z.string(),
    items: z.array(z.object({
      itemCode: z.string().min(1, "Required"),
      name: z.string().min(1, "Required"),
      spec: z.string().optional(),
      qty: z.number().min(1, "Min 1"),
      unitPrice: z.number().min(0),
    })).min(1, "Add at least one item")
    .refine(
      (items) => items.every(it => itemMasters.some(m => m.itemCode === it.itemCode)),
      { message: "All items must be selected from Registry" }
    ),
  }), [itemMasters])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      enquiryId,
      items: initialItems || [{ itemCode: "", name: "", qty: 1, unitPrice: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  })

  const watchedItems = useWatch({
    control: form.control,
    name: "items",
  })

  const subtotal = (watchedItems || []).reduce((acc, item) => acc + ((item?.qty || 0) * (item?.unitPrice || 0)), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  const [isSubmitting, setIsSubmitting] = React.useState(false)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    try {
      const result = await createQuotation(values)
      toast.success("Quotation submitted successfully")
      router.push(`/dashboard/quotations/${result.id}`)
    } catch {
      toast.error("Failed to submit quotation")
    } finally {
      setIsSubmitting(false)
    }
  }

  function fillFromMaster(index: number, m: ItemMaster) {
    form.setValue(`items.${index}.itemCode`, m.itemCode, { shouldValidate: true, shouldDirty: true })
    form.setValue(`items.${index}.name`, m.description || "", { shouldValidate: true, shouldDirty: true })
    form.setValue(`items.${index}.spec`, m.drawingNo ? `${m.drawingNo} REV ${m.revision}` : "", { shouldValidate: true, shouldDirty: true })
    form.setValue(`items.${index}.unitPrice`, m.sellingPrice || 0, { shouldValidate: true, shouldDirty: true })
    setActiveSuggestion(null)
  }

  const inputStyle = "rounded-xl h-11 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs w-full outline-none shadow-sm"
  const thStyle: React.CSSProperties = {
    padding: "0 10px",
    fontSize: "10px",
    fontWeight: 900,
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    color: "#636E72",
    textAlign: "left",
    height: "56px",
    whiteSpace: "nowrap",
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl" style={{ overflow: "visible" }}>
           {/* TABLE HEADER */}
           <div className="bg-[#F8F9FA]/80 px-10 py-5 border-b border-slate-50 flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-[0.2em] text-[#1D3534] flex items-center gap-2">
                <PackagePlus className="h-4 w-4 text-[#17686F]" /> Quotation Items Node
              </h3>
              <div className="flex items-center gap-2">
                 <Info className="h-3.5 w-3.5 text-slate-300" />
                 <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400">Strict Registry Validation Active</span>
              </div>
           </div>

           {/* DESKTOP TABLE */}
           <div className="hidden md:block" style={{ overflow: "visible" }}>
              <table className="w-full border-collapse">
                <thead className="bg-[#F8F9FA]/50">
                  <tr>
                    <th style={{ ...thStyle, paddingLeft: "40px", width: "180px" }}>Item Code</th>
                    <th style={thStyle}>Item Description</th>
                    <th style={thStyle}>Technical Spec</th>
                    <th style={{ ...thStyle, textAlign: "center", width: "90px" }}>Qty</th>
                    <th style={{ ...thStyle, textAlign: "right", width: "150px" }}>Unit Price</th>
                    <th style={{ ...thStyle, textAlign: "right", width: "160px", paddingRight: "40px" }}>Total</th>
                    <th style={{ ...thStyle, width: "60px" }}></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {fields.map((field, index) => {
                    const codeVal = watchedItems?.[index]?.itemCode ?? ""
                    const nameVal = watchedItems?.[index]?.name ?? ""
                    const drawVal = watchedItems?.[index]?.spec ?? ""
                    const codeSuggestions = codeVal ? itemMasters.filter(m => m.itemCode.toLowerCase().includes(codeVal.toLowerCase())).slice(0, 6) : []
                    const nameSuggestions = nameVal ? itemMasters.filter(m => (m.description || "").toLowerCase().includes(nameVal.toLowerCase())).slice(0, 6) : []
                    const drawSuggestions = drawVal ? itemMasters.filter(m => m.drawingNo && m.drawingNo.toLowerCase().includes(drawVal.toLowerCase())).slice(0, 6) : []

                    return (
                      <tr key={field.id} className="hover:bg-[#F8F9FA]/30 transition-colors group">
                        {/* CODE */}
                        <td className="pl-10 pr-2 py-4 relative">
                          <FormField control={form.control} name={`items.${index}.itemCode`} render={({ field: f }) => (
                            <div className="relative">
                              <input {...f} className={inputStyle} placeholder="SEARCH CODE..." autoComplete="off"
                                onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'code' } : null) }}
                                onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                              />
                              <SuggestionDropdown 
                                visible={activeSuggestion?.index === index && activeSuggestion?.type === 'code'}
                                items={codeSuggestions.map(m => ({ primary: m.itemCode, secondary: m.description ?? "" }))}
                                onSelect={(i) => fillFromMaster(index, codeSuggestions[i])}
                              />
                            </div>
                          )} />
                        </td>

                        {/* DESCRIPTION */}
                        <td className="px-2 py-4 relative">
                          <FormField control={form.control} name={`items.${index}.name`} render={({ field: f }) => (
                            <div className="relative">
                              <input {...f} className={inputStyle} placeholder="DESCRIPTION..." autoComplete="off"
                                onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'name' } : null) }}
                                onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                              />
                              <SuggestionDropdown 
                                visible={activeSuggestion?.index === index && activeSuggestion?.type === 'name'}
                                items={nameSuggestions.map(m => ({ primary: m.description ?? "", secondary: `${m.itemCode} // DWG: ${m.drawingNo ?? "—"}` }))}
                                onSelect={(i) => fillFromMaster(index, nameSuggestions[i])}
                              />
                            </div>
                          )} />
                        </td>

                        {/* SPEC */}
                        <td className="px-2 py-4 relative">
                          <FormField control={form.control} name={`items.${index}.spec`} render={({ field: f }) => (
                            <div className="relative">
                              <input {...f} className={cn(inputStyle, "text-slate-400 font-medium")} placeholder="TECHNICAL SPEC..." autoComplete="off"
                                onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'drawing' } : null) }}
                                onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                              />
                              <SuggestionDropdown 
                                visible={activeSuggestion?.index === index && activeSuggestion?.type === 'drawing'}
                                items={drawSuggestions.map(m => ({ primary: m.drawingNo ?? "", accent: `REV ${m.revision}`, secondary: `${m.itemCode} // ${m.description ?? ""}` }))}
                                onSelect={(i) => fillFromMaster(index, drawSuggestions[i])}
                              />
                            </div>
                          )} />
                        </td>

                        {/* QTY */}
                        <td className="px-2 py-4 text-center">
                          <FormField control={form.control} name={`items.${index}.qty`} render={({ field: f }) => (
                            <input type="number" {...f} className={cn(inputStyle, "text-center px-0")}
                              onChange={(e) => f.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                            />
                          )} />
                        </td>

                        {/* PRICE */}
                        <td className="px-2 py-4 text-right overflow-visible">
                          <FormField control={form.control} name={`items.${index}.unitPrice`} render={({ field: f }) => (
                            <input 
                              key={`price-${index}-${watchedItems?.[index]?.itemCode || 'none'}`}
                              type="text" 
                              className={cn(inputStyle, "text-right")} 
                              placeholder="0.00"
                              defaultValue={formatCurrency(f.value)}
                              onBlur={(e) => { const val = parseCurrency(e.target.value); f.onChange(val); e.target.value = formatCurrency(val) }}
                            />
                          )} />
                        </td>

                        {/* TOTAL */}
                        <td className="px-2 py-4 text-right pr-10">
                           <div className="text-[11px] font-black text-[#17686F] tracking-tighter">
                             AED {((watchedItems?.[index]?.qty || 0) * (watchedItems?.[index]?.unitPrice || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                           </div>
                        </td>

                        {/* TRASH */}
                        <td className="pr-6 py-4">
                           <Button type="button" variant="ghost" onClick={() => remove(index)} className="h-10 w-10 text-slate-200 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all">
                             <Trash2 className="h-4 w-4" />
                           </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
           </div>

           {/* MOBILE LIST */}
           <div className="md:hidden divide-y divide-slate-50 border-t border-slate-50" style={{ overflow: "visible" }}>
              {fields.map((field, index) => {
                const codeVal = watchedItems?.[index]?.itemCode ?? ""
                const nameVal = watchedItems?.[index]?.name ?? ""
                const drawVal = watchedItems?.[index]?.spec ?? ""
                const codeSuggestions = codeVal ? itemMasters.filter(m => m.itemCode.toLowerCase().includes(codeVal.toLowerCase())).slice(0, 6) : []
                const nameSuggestions = nameVal ? itemMasters.filter(m => (m.description || "").toLowerCase().includes(nameVal.toLowerCase())).slice(0, 6) : []
                const drawSuggestions = drawVal ? itemMasters.filter(m => m.drawingNo && m.drawingNo.toLowerCase().includes(drawVal.toLowerCase())).slice(0, 6) : []

                return (
                  <div key={field.id} className="p-6 space-y-6 bg-white relative">
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1 flex-1 relative">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Item Code</label>
                        <FormField control={form.control} name={`items.${index}.itemCode`} render={({ field: f }) => (
                          <div className="relative">
                            <input {...f} className={inputStyle} placeholder="SEARCH CODE..." autoComplete="off"
                              onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'code' } : null) }}
                              onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                            />
                            <SuggestionDropdown 
                              visible={activeSuggestion?.index === index && activeSuggestion?.type === 'code'}
                              items={codeSuggestions.map(m => ({ primary: m.itemCode, secondary: m.description ?? "" }))}
                              onSelect={(i) => fillFromMaster(index, codeSuggestions[i])}
                            />
                          </div>
                        )} />
                      </div>
                      <button type="button" onClick={() => remove(index)} className="mt-6 h-11 w-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-1 relative">
                      <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Description</label>
                      <FormField control={form.control} name={`items.${index}.name`} render={({ field: f }) => (
                        <div className="relative">
                          <input {...f} className={inputStyle} placeholder="DESCRIPTION..." autoComplete="off"
                            onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'name' } : null) }}
                            onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                          />
                          <SuggestionDropdown 
                            visible={activeSuggestion?.index === index && activeSuggestion?.type === 'name'}
                            items={nameSuggestions.map(m => ({ primary: m.description ?? "", secondary: `${m.itemCode} // DWG: ${m.drawingNo ?? "—"}` }))}
                            onSelect={(i) => fillFromMaster(index, nameSuggestions[i])}
                          />
                        </div>
                      )} />
                    </div>

                    <div className="space-y-1 relative">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Drawing & Revision</label>
                       <FormField control={form.control} name={`items.${index}.spec`} render={({ field: f }) => (
                        <div className="relative">
                          <input {...f} className={inputStyle} placeholder="DRAWING REV..." autoComplete="off"
                            onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'drawing' } : null) }}
                            onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                          />
                          <SuggestionDropdown 
                            visible={activeSuggestion?.index === index && activeSuggestion?.type === 'drawing'}
                            items={drawSuggestions.map(m => ({ primary: m.drawingNo ?? "", accent: `REV ${m.revision}`, secondary: `${m.itemCode} // ${m.description ?? ""}` }))}
                            onSelect={(i) => fillFromMaster(index, drawSuggestions[i])}
                          />
                        </div>
                      )} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Quantity</label>
                        <FormField control={form.control} name={`items.${index}.qty`} render={({ field: f }) => (
                          <input type="number" {...f} className={cn(inputStyle, "text-center")}
                            onChange={(e) => f.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                          />
                        )} />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Unit Price</label>
                        <FormField control={form.control} name={`items.${index}.unitPrice`} render={({ field: f }) => (
                          <input 
                            key={`price-mob-${index}-${watchedItems?.[index]?.itemCode || 'none'}`}
                            type="text" 
                            className={cn(inputStyle, "text-right")} 
                            placeholder="0.00"
                            defaultValue={formatCurrency(f.value)}
                            onBlur={(e) => { const val = parseCurrency(e.target.value); f.onChange(val); e.target.value = formatCurrency(val) }}
                          />
                        )} />
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-50 flex justify-between items-center px-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Total Valuation</span>
                      <span className="text-sm font-black text-[#17686F]">AED {((watchedItems?.[index]?.qty || 0) * (watchedItems?.[index]?.unitPrice || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                )
              })}
           </div>

           {/* ADD BUTTON & SUMMARY BAR */}
           <div className="px-10 py-8 bg-[#F8F9FA]/30 border-t border-slate-50 flex flex-col md:flex-row items-stretch md:items-start justify-between gap-8" style={{ overflow: "visible" }}>
              <Button type="button" variant="outline"
                onClick={() => append({ itemCode: "", name: "", qty: 1, unitPrice: 0 })}
                className="rounded-xl h-14 border-slate-100 text-slate-400 font-bold uppercase text-[10px] tracking-widest px-10 gap-3 hover:text-[#17686F] hover:border-[#17686F]/30 hover:bg-white transition-all shadow-sm">
                <Plus className="h-4 w-4" /> Add Registry Node
              </Button>

              <div className="text-right bg-white p-8 rounded-[2rem] border border-slate-100 space-y-4 flex-1 md:flex-none md:min-w-[360px] shadow-xl shadow-slate-200/20">
                <div className="flex justify-between items-center text-slate-400">
                  <span className="text-[10px] font-black uppercase tracking-widest">Gross Valuation</span>
                  <span className="text-sm font-black text-[#1D3534]">AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span className="text-[10px] font-black uppercase tracking-widest">VAT Adjustment (5%)</span>
                  <span className="text-sm font-black text-[#1D3534]">AED {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="pt-4 border-t border-slate-50 flex justify-between items-center">
                  <span className="text-[12px] font-black uppercase tracking-widest text-[#1D3534]">Aggregate Amount</span>
                  <span className="text-3xl font-black text-[#17686F] tracking-tighter leading-none">AED {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              </div>
           </div>
        </div>

        {/* ACTION FOOTER */}
        <div className="flex flex-col md:flex-row items-center justify-end gap-5">
          <Button 
            type="button" 
            variant="ghost" 
            className="h-14 px-10 font-bold uppercase text-[11px] tracking-widest text-slate-300 hover:text-[#2D3436] transition-all w-full md:w-auto"
            onClick={() => router.back()}
          >
            Discard Changes
          </Button>
          <Button 
            type="submit" 
            disabled={isSubmitting}
            className="h-14 px-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 border-0 gap-3 transition-all transform hover:scale-[1.02] active:scale-100 disabled:opacity-50 w-full md:w-auto"
          >
            {isSubmitting ? <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Syncing Protocol...</span> : <><CheckCircle2 className="h-5 w-5" /> {initialItems ? "Submit Revision Node" : "Authorize Quotation"}</>}
          </Button>
        </div>
      </form>
    </Form>
  )
}
