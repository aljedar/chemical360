"use client"

import * as React from "react"
import { useForm, useFieldArray, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Plus, Trash2, Hammer } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormMessage,
} from "@/components/ui/form"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { createQuotation } from "@/app/actions/quotation"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

const formSchema = z.object({
  enquiryId: z.string().min(1, "Required"),
  items: z.array(z.object({
    itemCode: z.string().min(1, "Required"),
    name: z.string().min(1, "Required"),
    spec: z.string().optional(),
    qty: z.number().min(1, "Qty must be at least 1"),
    unitPrice: z.number().min(0, "Price must be positive"),
  })).min(1, "Add at least one item"),
})

type FormValues = z.infer<typeof formSchema>

interface CreateQuotationDialogProps {
  enquiryId: string
  enquiryNumber: string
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

export function CreateQuotationDialog({ enquiryId, enquiryNumber }: CreateQuotationDialogProps) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      enquiryId,
      items: [{ itemCode: "", name: "", qty: 1, unitPrice: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items",
  })

  // Watch items for calculation
  const watchedItems = useWatch({
    control: form.control,
    name: "items"
  })

  const subtotal = (watchedItems || []).reduce((acc: number, item: { qty?: number; unitPrice?: number }) => {
    const qty = Number(item?.qty) || 0;
    const price = Number(item?.unitPrice) || 0;
    return acc + (qty * price);
  }, 0);

  const vat = subtotal * 0.05
  const total = subtotal + vat

  async function onSubmit(values: FormValues) {
    try {
      const result = await createQuotation(values)
      if (!result) throw new Error("Failed to create quotation")
      
      toast.success("Quotation generated and sent")
      setOpen(false)
      form.reset()
      router.push(`/dashboard/quotations/${result.id}`)
    } catch (error) {
      toast.error("Failed to create quotation")
      console.error(error)
    }
  }


  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="h-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold text-[11px] uppercase tracking-widest px-6 shadow-sm hover:shadow-md transition-all border-0 gap-2">
          <Plus className="h-4 w-4" /> Create Quotation
        </Button>
      </DialogTrigger>
      <DialogContent 
        className="rounded-[3rem] sm:max-w-6xl border-0 bg-white p-0 overflow-hidden shadow-2xl shadow-slate-200"
      >
        <div className="pl-10 pt-10 pb-10 pr-20 flex flex-col gap-10">
          <div className="flex flex-row items-center justify-between border-b border-slate-100 pb-8">
            <div className="text-left space-y-1">
              <h2 className="text-4xl font-black uppercase tracking-tighter text-[#1D3534]">Quotation Draft</h2>
              <div className="flex items-center gap-3">
                 <div className="h-1 w-6 bg-emerald-500 rounded-full" />
                 <p className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400">Ref: {enquiryNumber === "RCC/ENQ/" || enquiryNumber === "JSF/ENQ/" || !enquiryNumber ? "DIRECT QUOTE" : enquiryNumber} {"//"} Extraction Node</p>
              </div>
            </div>
            <div className="rounded-3xl bg-gradient-to-br from-[#17686F] to-[#1D3534] p-6 text-white shadow-xl shadow-[#17686F]/20 mr-12 md:mr-14">
              <span className="text-[10px] uppercase font-black opacity-80 tracking-widest block mb-1">Total Valuation</span>
              <div className="text-3xl font-black tracking-tighter">AED {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-8">
              <div className="rounded-3xl border border-slate-100 overflow-hidden bg-slate-50/30">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow className="border-b border-slate-100 hover:bg-transparent capitalize">
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest h-14 px-6 text-center">Code</TableHead>
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest h-14">Item Description</TableHead>
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest h-14">Specifications</TableHead>
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest h-14 text-center">Qty</TableHead>
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest h-14 text-right pr-10">Unit Price</TableHead>
                      <TableHead className="w-12"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.map((field, index) => (
                      <TableRow key={field.id} className="border-b border-white/5 hover:bg-[#17686F]/5 transition-colors">
                        <TableCell className="p-3">
                          <FormField
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            control={form.control as any}
                            name={`items.${index}.itemCode`}
                            render={({ field }) => (
                              <FormControl>
                                <div className="space-y-1">
                                  <input 
                                    {...field} 
                                    placeholder="CODE"
                                    className="w-full bg-white border border-slate-200 rounded-xl h-11 px-4 text-xs font-bold focus:border-[#17686F] transition-all outline-none"
                                  />
                                  <FormMessage className="text-[9px] font-bold text-rose-500" />
                                </div>
                              </FormControl>
                            )}
                          />
                        </TableCell>
                        <TableCell className="p-3">
                          <FormField
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            control={form.control as any}
                            name={`items.${index}.name`}
                            render={({ field }) => (
                              <FormControl>
                                <div className="space-y-1">
                                  <input 
                                    {...field} 
                                    placeholder="Item Name"
                                    className="w-full bg-white border border-slate-200 rounded-xl h-11 px-4 text-xs font-bold focus:border-[#17686F] transition-all outline-none"
                                  />
                                  <FormMessage className="text-[9px] font-bold text-rose-500" />
                                </div>
                              </FormControl>
                            )}
                          />
                        </TableCell>
                        <TableCell className="p-3">
                          <FormField
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            control={form.control as any}
                            name={`items.${index}.spec`}
                            render={({ field }) => (
                              <FormControl>
                                <input 
                                  {...field} 
                                  placeholder="Technical Spec"
                                  className="w-full bg-white border border-slate-200 rounded-xl h-11 px-4 text-xs font-bold focus:border-[#17686F] transition-all outline-none"
                                />
                              </FormControl>
                            )}
                          />
                        </TableCell>
                        <TableCell className="p-3 w-28 text-center">
                          <FormField
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            control={form.control as any}
                            name={`items.${index}.qty`}
                            render={({ field }) => (
                              <FormControl>
                                <div className="space-y-1">
                                  <input 
                                    type="number"
                                    {...field} 
                                    onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                                    className="w-full bg-white border border-slate-200 rounded-xl h-11 px-4 text-xs font-bold focus:border-[#17686F] transition-all outline-none text-center"
                                  />
                                  <FormMessage className="text-[9px] font-bold text-rose-500" />
                                </div>
                              </FormControl>
                            )}
                          />
                        </TableCell>
                        <TableCell className="p-3 w-40">
                          <FormField
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            control={form.control as any}
                            name={`items.${index}.unitPrice`}
                            render={({ field }) => (
                              <FormControl>
                                <div className="space-y-1">
                                  <input 
                                    type="text"
                                    className="w-full bg-white border border-slate-200 rounded-xl h-11 px-4 text-xs font-bold focus:border-[#17686F] transition-all outline-none text-right pr-6"
                                    placeholder="0.00"
                                    defaultValue={formatCurrency(field.value)}
                                    onBlur={(e) => {
                                      const val = parseCurrency(e.target.value)
                                      field.onChange(val)
                                      e.target.value = formatCurrency(val)
                                    }}
                                  />
                                  <FormMessage className="text-[9px] font-bold text-rose-500" />
                                </div>
                              </FormControl>
                            )}
                          />
                        </TableCell>
                        <TableCell className="p-3 text-center">
                          <Button 
                            type="button" 
                            variant="ghost" 
                            onClick={() => remove(index)}
                            className="h-10 w-10 p-0 text-slate-300 hover:text-rose-500 hover:bg-rose-50 border border-transparent hover:border-rose-100 rounded-xl transition-all"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="flex items-start justify-between">
                <Button 
                  type="button" 
                  onClick={() => append({ itemCode: "", name: "", qty: 1, unitPrice: 0 })}
                  className="rounded-2xl h-14 border border-[#17686F]/20 bg-[#17686F]/5 text-[#17686F] hover:bg-[#17686F]/10 font-black uppercase text-[10px] tracking-[0.3em] transition-all px-8 shadow-sm group"
                >
                  <Plus className="mr-3 h-4 w-4 group-hover:rotate-90 transition-transform" /> New Item Entry
                </Button>

                <div className="text-right min-w-[340px] border border-slate-50 p-8 rounded-[2rem] bg-slate-50/50 space-y-4">
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-slate-300 tracking-widest">Subtotal Value</span>
                    <span className="text-xl font-black text-[#1D3534] tracking-tighter">AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase text-slate-300 tracking-widest">VAT (5%)</span>
                    <span className="text-xl font-black text-[#1D3534] tracking-tighter">AED {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="h-px bg-slate-100" />
                  <div className="flex justify-between items-center pt-2">
                    <span className="text-[10px] font-black uppercase text-[#17686F] tracking-[0.4em]">Final Quote Total</span>
                    <span className="text-3xl font-black text-[#1D3534] tracking-tighter">AED {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-8 pt-8 border-t border-slate-50">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="rounded-2xl h-16 uppercase text-[10px] font-black tracking-[0.5em] text-[#1D3534]/40 hover:text-rose-600 hover:bg-rose-50/50 transition-all"
                >
                  Terminate Draft
                </Button>
                <Button 
                  type="submit" 
                  className="rounded-2xl h-16 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-black uppercase text-xs tracking-[0.4em] shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:-translate-y-1 transition-all border-0"
                >
                  Execute & Dispatch Quotation
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
