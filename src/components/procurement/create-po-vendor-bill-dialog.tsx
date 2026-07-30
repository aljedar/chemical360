"use client"

import * as React from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FileText, Calendar, Building2, Plus, Trash2, Receipt, ArrowRight, ShieldCheck } from "lucide-react"
import { createVendorBill } from "@/app/actions/vendor"
import { toast } from "sonner"

const lineSchema = z.object({
  description: z.string().min(1, "Description is required"),
  quantity: z.coerce.number().min(0.01),
  unitPrice: z.coerce.number().min(0),
  total: z.coerce.number()
})

const formSchema = z.object({
  vendorName: z.string().min(1, "Vendor Name is required"),
  billNumber: z.string().min(1, "Supplier Invoice / Bill number is required"),
  date: z.string().min(1, "Date is required"),
  dueDate: z.string().optional(),
  accountId: z.string().min(1, "Account is required"),
  notes: z.string().optional(),
  vatAmount: z.coerce.number().min(0),
  items: z.array(lineSchema).min(1, "At least one item is required")
})

interface CreatePOVendorBillDialogProps {
  po: {
    id: string
    poNumber: string
    supplierId: string
    supplierName: string
    supplierTRN?: string
    totalCost: number
    items: {
      description: string
      qty: number
      unitCost: number
      totalValue: number
    }[]
  }
  accounts: { id: string; name: string; accountNumber: string; type: string }[]
}

export function CreatePOVendorBillDialog({ po, accounts }: CreatePOVendorBillDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // ── Smart Account Auto-Detection based on PO Items ──────────────────────────
  const eligibleAccounts = accounts.filter(a => a.type === "EXPENSE" || a.type === "ASSET" || a.type === "LIABILITY")

  const detectBestAccount = React.useCallback(() => {
    const itemText = po.items.map(i => `${i.description}`.toLowerCase()).join(" ")

    // 1. Check for Machinery & Equipment / Fixed Assets
    const isMachinery = /machine|press brake|shearing|cnc|equipment|tooling|lathe|laser|cutter|compressor|generator/i.test(itemText)
    if (isMachinery) {
      const machineryAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1104") || a.name.toLowerCase().includes("machiner"))
      if (machineryAcc) return machineryAcc.id
    }

    // 2. Check for Furniture & Office Equipment
    const isFurniture = /furniture|desk|chair|table|computer|laptop|server/i.test(itemText)
    if (isFurniture) {
      const furnitureAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1101") || a.name.toLowerCase().includes("furniture"))
      if (furnitureAcc) return furnitureAcc.id
    }

    // 3. Check for Vehicles
    const isVehicle = /vehicle|car|truck|forklift|pickup|van/i.test(itemText)
    if (isVehicle) {
      const vehicleAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1105") || a.name.toLowerCase().includes("vehicle"))
      if (vehicleAcc) return vehicleAcc.id
    }

    // 4. Default to Inventory (1250) for stock/raw materials or Cost of Sales (5101)
    const inventoryAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("1250"))
    if (inventoryAcc) return inventoryAcc.id

    const cosAcc = eligibleAccounts.find(a => a.accountNumber.startsWith("5101"))
    if (cosAcc) return cosAcc.id

    return eligibleAccounts[0]?.id || ""
  }, [po.items, eligibleAccounts])

  const defaultAccountId = detectBestAccount()

  const initialItems = po.items.map(item => ({
    description: item.description,
    quantity: Number(item.qty),
    unitPrice: Number(item.unitCost),
    total: Number(item.totalValue)
  }))

  const subtotalFromPO = po.items.reduce((sum, item) => sum + (Number(item.qty) * Number(item.unitCost)), 0)
  const initialVat = subtotalFromPO * 0.05

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      vendorName: po.supplierName,
      billNumber: "",
      date: new Date().toISOString().split('T')[0],
      dueDate: "",
      accountId: defaultAccountId,
      notes: `Generated from Approved PO: ${po.poNumber}`,
      vatAmount: Number(initialVat.toFixed(2)),
      items: initialItems.length > 0 ? initialItems : [{ description: "PO Items", quantity: 1, unitPrice: subtotalFromPO, total: subtotalFromPO }]
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items"
  })

  const watchItems = form.watch("items")
  const watchVat = form.watch("vatAmount")

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) {
      const freshItems = po.items.map(item => ({
        description: item.description || "PO Item",
        quantity: Number(item.qty) || 1,
        unitPrice: Number(item.unitCost) || 0,
        total: Number(item.totalValue) || Number((item.qty * item.unitCost).toFixed(2))
      }))

      const calcSubtotal = freshItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0)
      const calcVat = Number((calcSubtotal * 0.05).toFixed(2))

      form.reset({
        vendorName: po.supplierName,
        billNumber: "",
        date: new Date().toISOString().split('T')[0],
        dueDate: "",
        accountId: defaultAccountId,
        notes: `Generated from Approved PO: ${po.poNumber}`,
        vatAmount: calcVat,
        items: freshItems.length > 0 ? freshItems : [{ description: "PO Items", quantity: 1, unitPrice: calcSubtotal, total: calcSubtotal }]
      })
    }
    setOpen(isOpen)
  }

  React.useEffect(() => {
    watchItems.forEach((item, index) => {
      const total = Number((item.quantity || 0) * (item.unitPrice || 0))
      if (item.total !== total) {
        form.setValue(`items.${index}.total`, total)
      }
    })
  }, [watchItems, form])

  const subtotal = watchItems.reduce((sum, item) => sum + (Number(item.total) || 0), 0)
  const grandTotal = subtotal + (Number(watchVat) || 0)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsSubmitting(true)
      const res = await createVendorBill({
        vendorName: values.vendorName,
        billNumber: values.billNumber,
        date: new Date(values.date),
        dueDate: values.dueDate ? new Date(values.dueDate) : undefined,
        amount: grandTotal,
        vatAmount: values.vatAmount,
        accountId: values.accountId,
        supplierId: po.supplierId,
        purchaseOrderId: po.id,
        notes: values.notes,
        items: values.items
      })

      if (res.success) {
        toast.success(`Vendor Bill ${values.billNumber} created successfully & linked to ${po.poNumber}`)
        setOpen(false)
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to generate Vendor Bill")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full rounded-2xl h-16 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-[11px] tracking-widest shadow-xl shadow-emerald-600/20 flex items-center justify-center gap-3 border-0 transition-all active:scale-[0.98]">
          <Receipt className="h-5 w-5" /> Log Supplier Tax Invoice / Vendor Bill
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-[850px] p-0 overflow-hidden bg-white border-0 rounded-[2.5rem] shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-slate-900 p-8 text-white relative overflow-hidden">
          <div className="absolute right-0 top-0 opacity-10 pointer-events-none">
            <Receipt className="h-48 w-48 text-white -translate-y-10 translate-x-10" />
          </div>
          <DialogHeader className="relative z-10 space-y-2">
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-mono text-[10px] font-black uppercase tracking-widest border border-emerald-500/30">
                PO: {po.poNumber}
              </span>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Single-Point VAT Posting Protocol
              </span>
            </div>
            <DialogTitle className="text-3xl font-black tracking-tight text-white flex items-center gap-3">
              Generate Vendor Bill & Post VAT
            </DialogTitle>
            <DialogDescription className="text-slate-300 font-medium text-xs">
              Record official Supplier Tax Invoice details to post 5% Input VAT into Box 9 of the VAT Return Report.
            </DialogDescription>
          </DialogHeader>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 p-6 rounded-3xl border border-slate-100">
              <FormField
                control={form.control}
                name="vendorName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">Supplier Name</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input readOnly className="pl-11 h-12 bg-white border-slate-200 font-bold text-slate-900" {...field} />
                      </div>
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="billNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">Supplier Tax Invoice / Bill No. *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <FileText className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#17686F]" />
                        <Input placeholder="e.g. INV-988421" className="pl-11 h-12 bg-white border-slate-200 font-bold focus:border-[#17686F]" {...field} />
                      </div>
                    </FormControl>
                    <FormMessage className="text-[10px] font-bold text-rose-500" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="date"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">Invoice Date *</FormLabel>
                    <FormControl>
                      <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <Input type="date" className="pl-11 h-12 bg-white border-slate-200 font-bold text-slate-900" {...field} />
                      </div>
                    </FormControl>
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="accountId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-500">Posting Ledger Account *</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className="h-12 bg-white border-slate-200 font-bold text-slate-900">
                          <SelectValue placeholder="Select Ledger Account" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {eligibleAccounts.map(acc => (
                          <SelectItem key={acc.id} value={acc.id} className="font-medium text-xs">
                            [{acc.accountNumber}] {acc.name} ({acc.type})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormItem>
                )}
              />
            </div>

            {/* Line Items */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400">Stock Line Items (Inherited from PO)</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => append({ description: "", quantity: 1, unitPrice: 0, total: 0 })}
                  className="rounded-xl border-slate-200 text-slate-600 font-black text-[10px] uppercase tracking-widest"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Line
                </Button>
              </div>

              <div className="space-y-3">
                {fields.map((field, idx) => (
                  <div key={field.id} className="grid grid-cols-12 gap-3 items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div className="col-span-5">
                      <FormField
                        control={form.control}
                        name={`items.${idx}.description`}
                        render={({ field: inputField }) => (
                          <Input
                            {...inputField}
                            placeholder="Description"
                            className="h-10 bg-white border-slate-200 font-medium text-xs text-slate-900"
                          />
                        )}
                      />
                    </div>
                    <div className="col-span-2">
                      <FormField
                        control={form.control}
                        name={`items.${idx}.quantity`}
                        render={({ field: inputField }) => (
                          <Input
                            {...inputField}
                            type="number"
                            step="any"
                            placeholder="Qty"
                            onChange={(e) => inputField.onChange(e.target.value === "" ? "" : Number(e.target.value))}
                            className="h-10 bg-white border-slate-200 font-bold text-xs text-center text-slate-900"
                          />
                        )}
                      />
                    </div>
                    <div className="col-span-2">
                      <FormField
                        control={form.control}
                        name={`items.${idx}.unitPrice`}
                        render={({ field: inputField }) => (
                          <Input
                            {...inputField}
                            type="number"
                            step="any"
                            placeholder="Unit Cost"
                            onChange={(e) => inputField.onChange(e.target.value === "" ? "" : Number(e.target.value))}
                            className="h-10 bg-white border-slate-200 font-bold text-xs text-right text-slate-900"
                          />
                        )}
                      />
                    </div>
                    <div className="col-span-2 text-right font-mono font-black text-slate-900 text-xs">
                      AED {((form.watch(`items.${idx}.quantity`) || 0) * (form.watch(`items.${idx}.unitPrice`) || 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                    <div className="col-span-1 text-right">
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => remove(idx)}
                          className="h-8 w-8 text-rose-500 hover:bg-rose-50 rounded-lg"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculations & VAT Summary */}
            <div className="p-6 bg-emerald-50/50 rounded-3xl border border-emerald-100 flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-emerald-700 font-black text-xs uppercase tracking-widest">
                  <ShieldCheck className="h-4 w-4" /> 5% Recoverable Input VAT
                </div>
                <p className="text-[11px] font-medium text-slate-500">
                  This amount will automatically populate **Box 9 (Input VAT)** on your UAE FTA VAT Return Report.
                </p>
              </div>

              <div className="flex items-center gap-8">
                <div className="text-right">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Input VAT (5%)</span>
                  <Input
                    type="number"
                    step="any"
                    className="h-10 w-32 bg-white border-emerald-200 text-right font-mono font-black text-emerald-700"
                    {...form.register("vatAmount", { valueAsNumber: true })}
                  />
                </div>

                <div className="text-right">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Total Payable</span>
                  <span className="text-2xl font-black font-mono text-slate-900">
                    AED {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-100">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-xl h-12 px-6 font-bold uppercase text-[10px] tracking-widest">
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-12 px-8 font-black uppercase text-[10px] tracking-widest shadow-lg shadow-emerald-600/20"
              >
                {isSubmitting ? "Posting Bill..." : "Confirm & Post Tax Invoice"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
