/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Trash2, Plus, PackagePlus, Info, CheckCircle2, ClipboardList } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { SignatureSelector } from "@/components/signatures/signature-selector"
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogHeader
} from "@/components/ui/dialog"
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
import { createQuotation } from "@/app/actions/quotation"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface Quotation {
  id: string
  quotationNumber: string | null
  status: string
  enquiry: { client: { name: string } }
}

interface ItemMaster {
  itemCode: string
  description: string | null
  drawingNo: string | null
  revision: number
  unit: string | null
  sellingPrice: number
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

export function NewQuotationDialog({ quotations = [], enquiries = [], itemMasters = [], users = [], customTrigger, loggedInUser = "", clients = [] }: { quotations?: Quotation[], enquiries?: any[], itemMasters?: ItemMaster[], users?: { id: string, name: string | null, lastName?: string | null }[], customTrigger?: React.ReactNode, loggedInUser?: string, clients?: { id: string, name: string, clientCode: string | null, country?: string | null }[] }) {
  const [open, setOpen] = React.useState(false)
  const [activeSuggestion, setActiveSuggestion] = React.useState<{index: number, type: 'code' | 'name' | 'drawing'} | null>(null)
  const router = useRouter()

  const formSchema = React.useMemo(() => z.object({
    clientId: z.string().min(1, "Required"),
    enquiryId: z.string().optional(),
    status: z.string().min(1, "Required"),
    preparedBy: z.string().min(1, "Prepared by is required to submit for approval"),
    preparedBySignature: z.string().optional(),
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
      qty: z.number().min(1, "Qty must be at least 1"),
      unitPrice: z.number().min(0, "Price must be positive"),
    })).min(1, "Add at least one item")
    .refine(
      (items) => items.every(it => itemMasters.some(m => m.itemCode === it.itemCode)),
      { message: "All item codes must be selected from the Item Master Registry" }
    ),
  }), [itemMasters])

  type FormValues = z.infer<typeof formSchema>

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      clientId: "",
      enquiryId: "",
      status: "DRAFT",
      preparedBy: loggedInUser,
      preparedBySignature: "",
      paymentTerms: "50 % in advance; 50 % upon delivery.",
      deliveryTerms: "Delivered to client's site in UAE as per client instructions.",
      leadTime: "7 to 10 days upon purchase order.",
      validity: "10 days.",
      remarks: "Manufacturing shall be done according to drawings sent by the client.\nAll tolerances are manufactured according to DIN ISO 2768 mk.\nAny deviation request from the agreed drawings shall be on client's expenses.",
      currency: "AED",
      exchangeRate: 1.0,
      vatRate: 5.0,
      items: [{ itemCode: "", name: "", unit: "PCS", qty: 1, unitPrice: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  })

  const watchedItems = useWatch({ control: form.control, name: "items" })
  const watchedCurrency = useWatch({ control: form.control, name: "currency" }) || "AED"
  const watchedVatRate = useWatch({ control: form.control, name: "vatRate" }) !== undefined ? useWatch({ control: form.control, name: "vatRate" }) : 5.0

  const subtotal = (watchedItems || []).reduce((acc: number, item: any) => {
    return acc + (Number(item?.qty) || 0) * (Number(item?.unitPrice) || 0)
  }, 0)
  const vat = subtotal * ((watchedVatRate || 0) / 100)
  const total = subtotal + vat

  const currencySymbol = watchedCurrency === "USD" ? "$" : watchedCurrency === "EUR" ? "€" : "AED"

  const [isSubmitting, setIsSubmitting] = React.useState(false)

  async function onSubmit(values: FormValues) {
    setIsSubmitting(true)
    try {
      await createQuotation(values)
      toast.success("Quotation generated successfully")
      setOpen(false)
      form.reset()
      router.refresh()
      router.push(`/dashboard/quotations`)
    } catch (error) {
      toast.error("Failed to create quotation")
      console.error(error)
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

  const inputStyle = "rounded-xl h-10 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-[11px] w-full outline-none"

  const thStyle: React.CSSProperties = {
    padding: "0 8px",
    fontSize: "9px",
    fontWeight: 900,
    textTransform: "uppercase",
    letterSpacing: "0.1em",
    color: "#636E72",
    textAlign: "left",
    height: "48px",
    whiteSpace: "nowrap",
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button className="rounded-xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 gap-3 border-0 transition-all">
            <Plus className="h-5 w-5" /> New Quotation
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="p-0 border-0 max-w-[1240px] w-full md:w-[98vw] max-h-[90vh] bg-white shadow-2xl rounded-[3rem] focus:outline-none flex flex-col overflow-hidden">
        <div className="flex flex-col overflow-hidden h-full">

          {/* HEADER */}
          <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-6 text-white relative overflow-hidden shrink-0">
             {/* DECORATIVE ELEMENTS */}
             <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-48 -mt-48 blur-3xl" />
             <div className="absolute bottom-0 left-0 w-64 h-64 bg-emerald-500/10 rounded-full -ml-32 -mb-32 blur-2xl" />
             
             <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
               <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                     <ClipboardList className="h-8 w-8 text-emerald-400" />
                  </div>
                  <div>
                     <h2 className="text-3xl font-black tracking-tight">New Quotation</h2>
                     <p className="text-white/60 text-sm font-medium">Strategic Pricing Entry // Commercial Hub</p>
                  </div>
               </div>

               <div className="bg-gradient-to-br from-[#17686F] to-[#008F72] backdrop-blur-md px-6 py-4 rounded-2xl border border-white/10 text-right shadow-xl">
                  <span className="text-[10px] font-black uppercase tracking-widest block text-white/70 mb-1">AGGREGATE VALUATION</span>
                  <div className="text-3xl font-black text-white tracking-tighter leading-none">AED {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
               </div>
             </div>
          </div>

          {/* SCROLLABLE CONTENT */}
          <div className="overflow-y-auto flex-1 custom-scrollbar">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <div className="p-5 md:px-8 md:py-5 space-y-4">

                  {/* CURRENCY & VAT CONFIGURATION BAR */}
                  <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-4 text-white shadow-md flex flex-col md:flex-row items-center justify-between gap-4 border border-slate-700/50">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-[#17686F] flex items-center justify-center font-black text-base text-white shadow-md shadow-[#17686F]/40">
                        {currencySymbol}
                      </div>
                      <div>
                        <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-emerald-400">Multi-Currency & VAT Setting</h4>
                        <p className="text-[10px] text-slate-300 font-medium">Select document currency and tax classification.</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 w-full md:w-auto">
                      <FormField
                        control={form.control}
                        name="currency"
                        render={({ field }) => (
                          <div className="space-y-0.5">
                            <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">Currency</label>
                            <select
                              {...field}
                              onChange={(e) => {
                                field.onChange(e)
                                const val = e.target.value
                                if (val === "USD") form.setValue("exchangeRate", 3.6725)
                                else if (val === "EUR") form.setValue("exchangeRate", 4.00)
                                else form.setValue("exchangeRate", 1.0)
                              }}
                              className="h-9 px-3 bg-slate-800 border border-slate-600 rounded-lg text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                            >
                              <option value="AED">AED - UAE Dirham</option>
                              <option value="USD">USD ($) - US Dollar</option>
                              <option value="EUR">EUR (€) - Euro</option>
                            </select>
                          </div>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="vatRate"
                        render={({ field }) => (
                          <div className="space-y-0.5">
                            <label className="text-[8px] font-black uppercase tracking-widest text-slate-400">VAT Treatment</label>
                            <select
                              value={field.value}
                              onChange={(e) => field.onChange(parseFloat(e.target.value))}
                              className="h-9 px-3 bg-slate-800 border border-slate-600 rounded-lg text-xs font-bold text-white focus:outline-none focus:border-emerald-400"
                            >
                              <option value={5.0}>5% Standard UAE VAT</option>
                              <option value={0.0}>0% Overseas Export</option>
                            </select>
                          </div>
                        )}
                      />
                    </div>
                  </div>

                  {/* TOP FIELDS */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="clientId"
                        render={({ field }) => (
                          <FormItem className="space-y-1">
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Client</FormLabel>
                            <Select 
                              onValueChange={(val) => {
                                field.onChange(val)
                                const selectedClient = clients?.find(c => c.id === val)
                                if (selectedClient) {
                                  const country = (selectedClient.country || "").trim().toLowerCase()
                                  const isUAE = country === "united arab emirates" || country === "uae" || country === "u.a.e." || country === "dubai" || country === "abu dhabi"
                                  if (isUAE) {
                                    form.setValue("currency", "AED")
                                    form.setValue("exchangeRate", 1.0)
                                    form.setValue("vatRate", 5.0)
                                  } else {
                                    form.setValue("currency", "USD")
                                    form.setValue("exchangeRate", 3.6725)
                                    form.setValue("vatRate", 0.0)
                                  }
                                }
                              }} 
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger className={inputStyle}>
                                  <SelectValue placeholder="SELECT CLIENT...">
                                    {field.value && (() => {
                                      const client = clients?.find(c => c.id === field.value);
                                      if (!client) return "SELECT CLIENT...";
                                      return (
                                        <div className="flex items-center gap-2 overflow-hidden text-left">
                                          <span className="font-black text-[#1D3534] truncate">{client.name}</span>
                                          <span className="text-[10px] font-bold text-[#17686F] uppercase tracking-wider shrink-0">
                                            {client.clientCode || "NO CODE"}
                                          </span>
                                        </div>
                                      );
                                    })()}
                                  </SelectValue>
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl">
                                {clients?.map((client) => (
                                  <SelectItem key={client.id} value={client.id} className="p-3 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5">
                                    <div className="flex flex-col">
                                      <span className="text-[11px] font-black text-[#1D3534]">{client.name}</span>
                                      <span className="text-[9px] font-bold text-[#17686F] uppercase tracking-wider">
                                        {client.clientCode || "NO CODE"} {client.country ? `(${client.country})` : ""}
                                      </span>
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage className="text-[10px] uppercase font-bold tracking-widest text-rose-500" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="enquiryId"
                        render={({ field }) => (
                          <FormItem className="space-y-1">
                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Source Enquiry (Optional)</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger className={inputStyle}>
                                  <SelectValue placeholder="LINK TO ENQUIRY..." />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl">
                                {enquiries.filter(e => form.watch('clientId') ? e.clientId === form.watch('clientId') : true).map((enq) => (
                                  <SelectItem key={enq.id} value={enq.id} className="p-3 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5">
                                    <div className="flex flex-col">
                                      <span className="text-[11px] font-black text-[#1D3534]">{enq.enquiryNumber}</span>
                                      {enq.client?.name && (
                                        <span className="text-[9px] font-bold text-[#17686F] uppercase tracking-wider">
                                          {enq.client.name}
                                        </span>
                                      )}
                                    </div>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage className="text-[10px] uppercase font-bold tracking-widest text-rose-500" />
                          </FormItem>
                        )}
                      />
                  </div>

                  {/* ITEMS — MOBILE: CARD, DESKTOP: TABLE */}
                  <div>
                    {/* Desktop table */}
                    <div className="hidden md:block rounded-[2rem] border border-slate-100 shadow-sm bg-white" style={{ overflow: "visible" }}>
                      <div style={{ overflow: "visible", width: "100%" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", overflow: "visible" }}>
                          <thead style={{ background: "#F8F9FA" }}>
                            <tr>
                              <th style={{ ...thStyle, paddingLeft: "40px", width: "60px", textAlign: "center" }}>Item N°</th>
                              <th style={{ ...thStyle, width: "300px" }}>Item Description</th>
                              <th style={{ ...thStyle, textAlign: "center", width: "80px" }}>Unit</th>
                              <th style={{ ...thStyle, textAlign: "right", width: "130px" }}>Unit Price ({currencySymbol})</th>
                              <th style={{ ...thStyle, textAlign: "center", width: "100px" }}>Quantity</th>
                              <th style={{ ...thStyle, textAlign: "right", width: "130px" }}>Amount ({currencySymbol})</th>
                              <th style={{ ...thStyle, width: "56px" }}></th>
                            </tr>
                          </thead>
                          <tbody>
                            {fields.map((field, index) => {
                              const codeVal = watchedItems?.[index]?.itemCode ?? ""
                              const searchVal = codeVal.toLowerCase()
                              const nameSuggestions = codeVal ? itemMasters.filter(m => (m.description || "").toLowerCase().includes(searchVal) || m.itemCode.toLowerCase().includes(searchVal)).slice(0, 6) : []

                              return (
                                <tr key={field.id} style={{ borderBottom: "1px solid #f8fafc", height: "56px", overflow: "visible" }}>
                                  {/* ROW NO */}
                                  {/* ITEM N° (CODE SEARCH) */}
                                  <td style={{ paddingLeft: "40px", paddingRight: "8px", overflow: "visible", position: "relative" }}>
                                    <FormField
                                      control={form.control}
                                      name={`items.${index}.itemCode`}
                                      render={({ field: f }) => (
                                        <div style={{ position: "relative" }}>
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
                                      )}
                                    />
                                  </td>

                                  {/* DESCRIPTION */}
                                  <td style={{ padding: "0 8px" }}>
                                    <FormField
                                      control={form.control}
                                      name={`items.${index}.name`}
                                      render={({ field: f }) => (
                                        <input {...f} className={inputStyle} placeholder="DESCRIPTION..." autoComplete="off" />
                                      )}
                                    />
                                  </td>

                                  {/* UNIT */}
                                  <td style={{ padding: "0 8px", textAlign: "center" }}>
                                    <FormField
                                      control={form.control}
                                      name={`items.${index}.unit`}
                                      render={({ field: f }) => (
                                        <input type="text" {...f} className={cn(inputStyle, "text-center")} placeholder="PCS" />
                                      )}
                                    />
                                  </td>

                                  {/* UNIT PRICE */}
                                  <td style={{ padding: "0 8px", textAlign: "right" }}>
                                    <FormField
                                      control={form.control}
                                      name={`items.${index}.unitPrice`}
                                      render={({ field: f }) => (
                                        <input 
                                          key={`price-${index}-${watchedItems?.[index]?.itemCode || 'none'}`}
                                          type="text" 
                                          className={cn(inputStyle, "text-right")} 
                                          placeholder="0.00"
                                          defaultValue={formatCurrency(f.value)}
                                          onBlur={(e) => { const val = parseCurrency(e.target.value); f.onChange(val); e.target.value = formatCurrency(val) }}
                                        />
                                      )}
                                    />
                                  </td>

                                  {/* QTY */}
                                  <td style={{ padding: "0 8px", textAlign: "center" }}>
                                    <FormField
                                      control={form.control}
                                      name={`items.${index}.qty`}
                                      render={({ field: f }) => (
                                        <input type="number" {...f} className={cn(inputStyle, "text-center")}
                                          onChange={(e) => f.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                                        />
                                      )}
                                    />
                                  </td>

                                  {/* AMOUNT */}
                                  <td style={{ padding: "0 8px", textAlign: "right" }}>
                                    <div className="text-[12px] font-black text-[#17686F] tracking-tighter">
                                      {((watchedItems?.[index]?.qty || 0) * (watchedItems?.[index]?.unitPrice || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                    </div>
                                  </td>

                                  {/* DELETE */}
                                  <td style={{ padding: "0 16px 0 8px", textAlign: "center" }}>
                                    <button type="button" onClick={() => remove(index)}
                                      className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-all">
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* MOBILE: Card layout per item */}
                    <div className="md:hidden space-y-4">
                      {fields.map((field, index) => {
                        const nameVal = watchedItems?.[index]?.name ?? ""
                        const searchVal = nameVal.toLowerCase()
                        const nameSuggestions = nameVal ? itemMasters.filter(m => (m.description || "").toLowerCase().includes(searchVal) || m.itemCode.toLowerCase().includes(searchVal)).slice(0, 5) : []

                        return (
                          <div key={field.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Item #{index + 1}</span>
                              <button type="button" onClick={() => remove(index)}
                                className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-rose-400 hover:text-rose-600 hover:bg-rose-50 transition-all">
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>

                            {/* Item N° / Code */}
                            <div className="space-y-1">
                              <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Item N° / Code</label>
                              <FormField control={form.control} name={`items.${index}.itemCode`}
                                render={({ field: f }) => (
                                  <div style={{ position: "relative" }}>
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
                                )}
                              />
                            </div>

                            {/* Description */}
                            <div className="space-y-1">
                              <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Description</label>
                              <FormField control={form.control} name={`items.${index}.name`}
                                render={({ field: f }) => (
                                  <input {...f} className={inputStyle} placeholder="DESCRIPTION..." autoComplete="off" />
                                )}
                              />
                            </div>

                            {/* Unit */}
                            <div className="space-y-1">
                              <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Unit</label>
                              <FormField control={form.control} name={`items.${index}.unit`}
                                render={({ field: f }) => (
                                  <input type="text" {...f} className={inputStyle} placeholder="PCS" />
                                )}
                              />
                            </div>

                            {/* Qty + Price */}
                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Qty</label>
                                <FormField control={form.control} name={`items.${index}.qty`}
                                  render={({ field: f }) => (
                                    <input type="number" {...f} className={cn(inputStyle, "text-center")}
                                      onChange={(e) => f.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                                    />
                                  )}
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Unit Price</label>
                                <FormField control={form.control} name={`items.${index}.unitPrice`}
                                  render={({ field: f }) => (
                                    <input 
                                      key={`price-mob-${index}-${watchedItems?.[index]?.itemCode || 'none'}`}
                                      type="text" 
                                      className={cn(inputStyle, "text-right")} 
                                      placeholder="0.00"
                                      defaultValue={formatCurrency(f.value)}
                                      onBlur={(e) => { const val = parseCurrency(e.target.value); f.onChange(val); e.target.value = formatCurrency(val) }}
                                    />
                                  )}
                                />
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>

                  {/* BOTTOM BAR */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-start justify-between gap-4">
                    <Button type="button" variant="outline"
                      onClick={() => append({ itemCode: "", name: "", qty: 1, unitPrice: 0 })}
                      className="rounded-xl h-10 border-slate-100 text-slate-400 font-bold uppercase text-[10px] tracking-widest px-8 gap-3 hover:text-[#17686F] hover:border-[#17686F]/30 hover:bg-white transition-all shadow-sm">
                      <PackagePlus className="h-4 w-4" /> Add Item Row
                    </Button>
                    <div className="text-right bg-[#F8F9FA]/50 p-5 rounded-2xl border border-slate-50 space-y-2 flex-1 md:flex-none md:min-w-[300px]">
                      <div className="flex justify-between items-center text-slate-400">
                        <span className="text-[10px] font-black uppercase tracking-widest">Gross Valuation</span>
                        <span className="text-sm font-black">{currencySymbol} {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="flex justify-between items-center text-slate-400">
                        <span className="text-[10px] font-black uppercase tracking-widest">VAT Adjustment ({watchedVatRate}%)</span>
                        <span className="text-sm font-black">{currencySymbol} {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="pt-2 border-t border-slate-100 flex justify-between items-baseline">
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#1D3534]">Total Amount</span>
                        <span className="text-2xl font-black text-[#17686F] tracking-tight">{currencySymbol} {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                      </div>
                    </div>
                  </div>

                  {/* TERMS & CONDITIONS SECTION */}
                  <div className="pt-6 border-t border-slate-50 space-y-3">
                    <h3 className="text-[11px] font-black uppercase tracking-widest text-[#1D3534]">Terms & Conditions</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField control={form.control} name="paymentTerms" render={({ field }) => (
                        <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Payment Terms</FormLabel><FormControl><input {...field} className={inputStyle} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="deliveryTerms" render={({ field }) => (
                        <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Delivery Terms</FormLabel><FormControl><input {...field} className={inputStyle} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="leadTime" render={({ field }) => (
                        <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Lead Time</FormLabel><FormControl><input {...field} className={inputStyle} /></FormControl></FormItem>
                      )} />
                      <FormField control={form.control} name="validity" render={({ field }) => (
                        <FormItem><FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Validity</FormLabel><FormControl><input {...field} className={inputStyle} /></FormControl></FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="remarks" render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks</FormLabel>
                        <FormControl>
                          <textarea {...field} className={cn(inputStyle, "h-20 py-3 resize-none")} />
                        </FormControl>
                      </FormItem>
                    )} />
                  </div>

                  {/* PREPARED BY SECTION */}
                  <div className="pt-6 border-t border-slate-50">
                    <input type="hidden" {...form.register("preparedBySignature")} />
                    <FormField
                      control={form.control}
                      name="preparedBy"
                      render={({ field }) => (
                        <FormItem className="space-y-0">
                          <FormControl>
                              <SignatureSelector 
                                value={field.value || ""} 
                                onChange={field.onChange} 
                                onSignatureChange={(val) => form.setValue("preparedBySignature", val || "")}
                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"
                                label="Prepared By (Signee Name)"
                                previewLabel="Digital Signature"
                              />
                          </FormControl>
                          <FormMessage className="text-[9px] uppercase font-bold text-rose-500" />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* FOOTER */}
                <div className="px-6 md:px-8 py-4 bg-white border-t border-slate-100 grid grid-cols-2 gap-4 sticky bottom-0 z-10">
                  <Button type="button" variant="ghost" onClick={() => setOpen(false)}
                    className="h-12 font-bold uppercase text-[10px] tracking-widest text-slate-300 hover:text-[#2D3436] transition-all">
                    Discard
                  </Button>
                  <Button type="submit" disabled={isSubmitting}
                    className="h-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-2 disabled:opacity-50">
                    <CheckCircle2 className="h-4 w-4" /> 
                    {isSubmitting ? "Generating Protocol..." : "Generate Quotation"}
                  </Button>
                </div>
              </form>
            </Form>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
