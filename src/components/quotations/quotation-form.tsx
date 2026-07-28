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
import { Form, FormField, FormItem, FormLabel, FormControl } from "@/components/ui/form"

export interface ItemMaster {
  itemCode: string
  description: string | null
  drawingNo: string | null
  revision: number
  unit: string | null
  sellingPrice: number
}

export interface QuotationItem {
  itemCode: string
  name: string
  unit?: string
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
  initialData,
  itemMasters = [],
  baseQuotationId
}: { 
  enquiryId: string, 
  initialItems?: any[],
  initialData?: any,
  itemMasters?: ItemMaster[],
  baseQuotationId?: string
}) {
  const router = useRouter()
  const [activeSuggestion, setActiveSuggestion] = React.useState<{index: number, type: 'code' | 'name' | 'drawing'} | null>(null)
  
  const formSchema = React.useMemo(() => z.object({
    enquiryId: z.string(),
    baseQuotationId: z.string().optional(),
    paymentTerms: z.string().optional(),
    deliveryTerms: z.string().optional(),
    leadTime: z.string().optional(),
    validity: z.string().optional(),
    remarks: z.string().optional(),
    currency: z.string().optional(),
    exchangeRate: z.number().optional(),
    vatRate: z.number().optional(),
    items: z.array(z.object({
      itemCode: z.string().min(1, "Required"),
      name: z.string().min(1, "Required"),
      unit: z.string().optional(),
      qty: z.number().min(1, "Min 1"),
      unitPrice: z.number().min(0),
    })).min(1, "Add at least one item")
    .refine(
      (items) => items.every(it => itemMasters.some(m => m.itemCode === it.itemCode)),
      { message: "All items must be selected from Registry" }
    ),
  }), [itemMasters])

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      enquiryId,
      baseQuotationId,
      items: initialItems || [{ itemCode: "", name: "", unit: "PCS", qty: 1, unitPrice: 0 }],
      paymentTerms: initialData?.paymentTerms || "",
      deliveryTerms: initialData?.deliveryTerms || "",
      leadTime: initialData?.leadTime || "",
      validity: initialData?.validity || "",
      remarks: initialData?.remarks || "Manufacturing shall be done according to drawings sent by the client.\nAll tolerances are manufactured according to DIN ISO 2768 mk.\nAny deviation request from the agreed drawings shall be on client's expenses.",
      currency: initialData?.currency || "AED",
      exchangeRate: initialData?.exchangeRate || 1.0,
      vatRate: initialData?.vatRate !== undefined ? initialData.vatRate : 5.0,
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

  const watchedCurrency = useWatch({ control: form.control, name: "currency" }) || "AED"
  const watchedVatRate = useWatch({ control: form.control, name: "vatRate" }) !== undefined ? useWatch({ control: form.control, name: "vatRate" }) : 5.0

  const subtotal = (watchedItems || []).reduce((acc, item) => acc + ((item?.qty || 0) * (item?.unitPrice || 0)), 0)
  const vat = subtotal * ((watchedVatRate || 0) / 100)
  const total = subtotal + vat

  const currencySymbol = watchedCurrency === "USD" ? "$" : watchedCurrency === "EUR" ? "€" : "AED"

  const [isSubmitting, setIsSubmitting] = React.useState(false)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsSubmitting(true)
    try {
      const result = await createQuotation(values)
      if (!result) throw new Error("Failed to create quotation")
      toast.success("Quotation generated successfully")
      router.push(`/dashboard/quotations/${result.id}`)
    } catch {
      toast.error("Failed to submit quotation")
    } finally {
      setIsSubmitting(false)
    }
  }

  function fillFromMaster(index: number, m: ItemMaster) {
    form.setValue(`items.${index}.itemCode`, m.itemCode, { shouldValidate: true, shouldDirty: true })
    form.setValue(`items.${index}.name`, m.description || m.itemCode, { shouldValidate: true, shouldDirty: true })
    form.setValue(`items.${index}.unit`, m.unit || "PCS", { shouldValidate: true, shouldDirty: true })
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

        {/* CURRENCY & TAX CONFIGURATION BAR */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-[2rem] p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border border-slate-700/50">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-[#17686F] flex items-center justify-center font-black text-lg text-white shadow-lg shadow-[#17686F]/40">
              {currencySymbol}
            </div>
            <div>
              <h4 className="text-xs font-black uppercase tracking-[0.2em] text-emerald-400">Multi-Currency & VAT Setting</h4>
              <p className="text-[11px] text-slate-300 font-medium">Select document currency and tax classification for local or international clients.</p>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            {/* CURRENCY SELECTOR */}
            <FormField
              control={form.control}
              name="currency"
              render={({ field }) => (
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Currency</label>
                  <select
                    {...field}
                    onChange={(e) => {
                      field.onChange(e)
                      const val = e.target.value
                      if (val === "USD") form.setValue("exchangeRate", 3.6725)
                      else if (val === "EUR") form.setValue("exchangeRate", 4.00)
                      else form.setValue("exchangeRate", 1.0)
                    }}
                    className="h-11 px-4 bg-slate-800 border border-slate-600 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="AED">AED - UAE Dirham (Base)</option>
                    <option value="USD">USD ($) - US Dollar</option>
                    <option value="EUR">EUR (€) - Euro</option>
                  </select>
                </div>
              )}
            />

            {/* VAT RATE SELECTOR */}
            <FormField
              control={form.control}
              name="vatRate"
              render={({ field }) => (
                <div className="space-y-1">
                  <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">VAT Treatment</label>
                  <select
                    value={field.value}
                    onChange={(e) => field.onChange(parseFloat(e.target.value))}
                    className="h-11 px-4 bg-slate-800 border border-slate-600 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value={5.0}>5% Standard UAE VAT</option>
                    <option value={0.0}>0% Zero-Rated / Overseas Export</option>
                  </select>
                </div>
              )}
            />
          </div>
        </div>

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
                    <th style={{ ...thStyle, paddingLeft: "40px", width: "60px", textAlign: "center" }}>Item N°</th>
                    <th style={{ ...thStyle, width: "300px" }}>Item Description</th>
                    <th style={{ ...thStyle, textAlign: "center", width: "80px" }}>Unit</th>
                    <th style={{ ...thStyle, textAlign: "center", width: "90px" }}>Qty</th>
                    <th style={{ ...thStyle, textAlign: "right", width: "150px" }}>Unit Price ({currencySymbol})</th>
                    <th style={{ ...thStyle, textAlign: "right", width: "160px", paddingRight: "40px" }}>Total ({currencySymbol})</th>
                    <th style={{ ...thStyle, width: "60px" }}></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {fields.map((field, index) => {
                    const codeVal = watchedItems?.[index]?.itemCode ?? ""
                    const searchVal = codeVal.toLowerCase()
                    const nameSuggestions = codeVal ? itemMasters.filter(m => (m.description || "").toLowerCase().includes(searchVal) || m.itemCode.toLowerCase().includes(searchVal)).slice(0, 6) : []

                    return (
                      <tr key={field.id} className="hover:bg-[#F8F9FA]/30 transition-colors group">
                        {/* ITEM N° (CODE SEARCH) */}
                        <td className="pl-10 pr-2 py-4 relative">
                          <FormField control={form.control} name={`items.${index}.itemCode`} render={({ field: f }) => (
                            <div className="relative">
                              <input {...f} className={inputStyle} placeholder="CODE..." autoComplete="off"
                                onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'code' } : null) }}
                                onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                              />
                              <SuggestionDropdown 
                                visible={activeSuggestion?.index === index && activeSuggestion?.type === 'code'}
                                items={nameSuggestions.map(m => ({ primary: m.itemCode, secondary: `${m.description || m.itemCode} // UNIT: ${m.unit || "PCS"}` }))}
                                onSelect={(i) => fillFromMaster(index, nameSuggestions[i])}
                              />
                            </div>
                          )} />
                        </td>

                        {/* DESCRIPTION */}
                        <td className="px-2 py-4 relative">
                          <FormField control={form.control} name={`items.${index}.name`} render={({ field: f }) => (
                            <input {...f} className={inputStyle} placeholder="DESCRIPTION..." autoComplete="off" />
                          )} />
                        </td>

                        {/* UNIT */}
                        <td className="px-2 py-4 relative">
                          <FormField control={form.control} name={`items.${index}.unit`} render={({ field: f }) => (
                            <div className="relative">
                              <input type="text" {...f} className={cn(inputStyle, "text-center text-slate-400 font-medium")} placeholder="PCS" autoComplete="off" />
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
                           <button type="button" onClick={() => remove(index)} className="h-11 w-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center hover:bg-rose-100 hover:text-rose-600 transition-all">
                             <Trash2 className="h-4 w-4" />
                           </button>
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
                const searchVal = codeVal.toLowerCase()
                const nameSuggestions = codeVal ? itemMasters.filter(m => (m.description || "").toLowerCase().includes(searchVal) || m.itemCode.toLowerCase().includes(searchVal)).slice(0, 6) : []

                return (
                  <div key={field.id} className="p-6 space-y-6 bg-white relative">
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1 flex-1 relative">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Item N° / Code</label>
                        <FormField control={form.control} name={`items.${index}.itemCode`} render={({ field: f }) => (
                          <div className="relative">
                            <input {...f} className={inputStyle} placeholder="SEARCH CODE..." autoComplete="off"
                              onChange={(e) => { f.onChange(e); setActiveSuggestion(e.target.value.length > 0 ? { index, type: 'code' } : null) }}
                              onBlur={() => setTimeout(() => setActiveSuggestion(null), 200)}
                            />
                            <SuggestionDropdown 
                              visible={activeSuggestion?.index === index && activeSuggestion?.type === 'code'}
                              items={nameSuggestions.map(m => ({ primary: m.itemCode, secondary: `${m.description || m.itemCode} // UNIT: ${m.unit || "PCS"}` }))}
                              onSelect={(i) => fillFromMaster(index, nameSuggestions[i])}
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
                        <input {...f} className={inputStyle} placeholder="DESCRIPTION..." autoComplete="off" />
                      )} />
                    </div>

                    <div className="space-y-1 relative">
                       <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Unit</label>
                       <FormField control={form.control} name={`items.${index}.unit`} render={({ field: f }) => (
                        <div className="relative">
                          <input type="text" {...f} className={inputStyle} placeholder="PCS" autoComplete="off" />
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

           {/* TERMS & CONDITIONS SECTION */}
           <div className="px-10 pb-10 pt-8 space-y-5 bg-[#F8F9FA]/50 border-t border-slate-50 rounded-b-[2.5rem]">
             <h3 className="text-[11px] font-black uppercase tracking-widest text-[#1D3534]">Terms & Conditions</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <FormField control={form.control} name="paymentTerms" render={({ field }) => (
                 <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Payment Terms</FormLabel><FormControl><input {...field} className={cn(inputStyle, "bg-white")} /></FormControl></FormItem>
               )} />
               <FormField control={form.control} name="deliveryTerms" render={({ field }) => (
                 <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Delivery Terms</FormLabel><FormControl><input {...field} className={cn(inputStyle, "bg-white")} /></FormControl></FormItem>
               )} />
               <FormField control={form.control} name="leadTime" render={({ field }) => (
                 <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Lead Time</FormLabel><FormControl><input {...field} className={cn(inputStyle, "bg-white")} /></FormControl></FormItem>
               )} />
               <FormField control={form.control} name="validity" render={({ field }) => (
                 <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Validity</FormLabel><FormControl><input {...field} className={cn(inputStyle, "bg-white")} /></FormControl></FormItem>
               )} />
             </div>
             <FormField control={form.control} name="remarks" render={({ field }) => (
               <FormItem>
                 <FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks</FormLabel>
                 <FormControl>
                   <textarea {...field} className={cn(inputStyle, "bg-white h-24 py-4 resize-none")} />
                 </FormControl>
               </FormItem>
             )} />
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
