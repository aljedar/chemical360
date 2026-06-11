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
import { FileText, Calendar, Building2, Plus, Trash2, Hash } from "lucide-react"
import { createVendorBill } from "@/app/actions/vendor"
import { toast } from "sonner"

const lineSchema = z.object({
  description: z.string().min(1, "Description is required"),
  quantity: z.coerce.number().min(1),
  unitPrice: z.coerce.number().min(0),
  total: z.coerce.number()
})

const formSchema = z.object({
  vendorName: z.string().min(1, "Vendor Name is required"),
  billNumber: z.string().min(1, "Bill number is required"),
  date: z.string().min(1, "Date is required"),
  dueDate: z.string().optional(),
  accountId: z.string().min(1, "Expense account is required"),
  notes: z.string().optional(),
  vatAmount: z.coerce.number().min(0),
  items: z.array(lineSchema).min(1, "At least one item is required")
})

export function CreateVendorBillDialog({ accounts }: { accounts: { id: string; name: string; accountNumber: string; type: string }[] }) {
  const [open, setOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const expenseAccounts = accounts.filter(a => a.type === "EXPENSE" || a.type === "ASSET" || a.type === "LIABILITY") // Can capitalize anything

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      vendorName: "",
      billNumber: "",
      date: new Date().toISOString().split('T')[0],
      dueDate: "",
      accountId: "",
      notes: "",
      vatAmount: 0,
      items: [{ description: "", quantity: 1, unitPrice: 0, total: 0 }]
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "items"
  })

  // Auto-calculate line totals and VAT
  const items = form.watch("items")
  const vatAmount = form.watch("vatAmount")

  React.useEffect(() => {
    items.forEach((item, index) => {
      const total = (item.quantity || 0) * (item.unitPrice || 0)
      if (item.total !== total) {
        form.setValue(`items.${index}.total`, total)
      }
    })
  }, [items, form])

  const subtotal = items.reduce((sum, item) => sum + (item.total || 0), 0)
  const grandTotal = subtotal + (vatAmount || 0)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsSubmitting(true)
      await createVendorBill({
        ...values,
        date: new Date(values.date),
        dueDate: values.dueDate ? new Date(values.dueDate) : undefined,
        amount: grandTotal
      })
      toast.success("Vendor bill created successfully")
      setOpen(false)
      form.reset()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create vendor bill")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#17686F] hover:bg-[#125358] text-white rounded-xl shadow-lg shadow-[#17686F]/20 font-black uppercase tracking-widest text-[11px] h-12 px-6">
          <Plus className="h-4 w-4 mr-2" />
          New Vendor Bill
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden bg-white border-0 rounded-2xl shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="bg-slate-900 p-6 pb-8 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay"></div>
          <DialogHeader className="relative z-10">
            <DialogTitle className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <FileText className="h-6 w-6 text-emerald-400" />
              New Vendor Bill
            </DialogTitle>
            <DialogDescription className="text-slate-300 font-medium">
              Record a new supplier invoice to Accounts Payable.
            </DialogDescription>
          </DialogHeader>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="p-6 space-y-6">
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="vendorName"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Vendor / Supplier Name</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input placeholder="e.g. Dell Computers LLC" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="billNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Bill Number</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input placeholder="INV-2026-991" className="pl-9 h-12 bg-slate-50 border-slate-200 font-mono" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Bill Date</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input type="date" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Due Date (Optional)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input type="date" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="accountId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Expense Account Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select an expense account" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {expenseAccounts.map((acc) => (
                            <SelectItem key={acc.id} value={acc.id} className="font-medium">
                              {acc.accountNumber} - {acc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Items Table */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden">
                <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex justify-between items-center">
                  <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-600">Bill Items</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => append({ description: "", quantity: 1, unitPrice: 0, total: 0 })}
                    className="h-8 text-[10px] font-bold tracking-widest uppercase rounded-lg"
                  >
                    <Plus className="h-3 w-3 mr-1" /> Add Item
                  </Button>
                </div>
                <div className="p-4 space-y-3 bg-white">
                  {fields.map((field, index) => (
                    <div key={field.id} className="flex gap-3 items-start">
                      <FormField
                        control={form.control}
                        name={`items.${index}.description`}
                        render={({ field }) => (
                          <FormItem className="flex-1">
                            <FormControl>
                              <Input placeholder="Description..." className="h-10 bg-slate-50" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`items.${index}.quantity`}
                        render={({ field }) => (
                          <FormItem className="w-24">
                            <FormControl>
                              <Input type="number" placeholder="Qty" className="h-10 bg-slate-50 font-mono text-center" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name={`items.${index}.unitPrice`}
                        render={({ field }) => (
                          <FormItem className="w-32">
                            <FormControl>
                              <Input type="number" step="0.01" placeholder="Price" className="h-10 bg-slate-50 font-mono text-right" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <div className="w-32 h-10 flex items-center justify-end px-3 font-mono font-bold text-slate-700 bg-slate-50 rounded-md border border-slate-200">
                        {(items[index]?.total || 0).toFixed(2)}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-10 w-10 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg shrink-0"
                        onClick={() => remove(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="bg-slate-50 p-4 border-t border-slate-200 flex flex-col items-end gap-2">
                   <div className="flex justify-between w-64 text-sm font-medium text-slate-500">
                      <span>Subtotal:</span>
                      <span className="font-mono">{subtotal.toFixed(2)}</span>
                   </div>
                   <div className="flex justify-between w-64 text-sm font-medium text-slate-500 items-center">
                      <span>VAT Amount:</span>
                      <FormField
                        control={form.control}
                        name="vatAmount"
                        render={({ field }) => (
                          <FormItem className="w-32">
                            <FormControl>
                              <Input type="number" step="0.01" className="h-8 bg-white font-mono text-right" {...field} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                   </div>
                   <div className="flex justify-between w-64 text-lg font-black text-slate-900 pt-2 border-t border-slate-200">
                      <span>Total:</span>
                      <span className="font-mono text-emerald-600">{grandTotal.toFixed(2)}</span>
                   </div>
                </div>
              </div>

            </div>

            <div className="bg-slate-50 p-6 border-t border-slate-100 flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                className="h-12 px-6 rounded-xl font-black uppercase tracking-widest text-[11px]"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-black uppercase tracking-widest text-[11px] h-12 px-8"
              >
                {isSubmitting ? "Creating..." : "Save Vendor Bill"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
