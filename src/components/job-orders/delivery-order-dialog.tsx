"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { 
  Plus, 
  Trash2, 
  Truck, 
  Calendar, 
  Hash, 
  FileText,
  AlertCircle,
  CheckCircle2,
  Loader2
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { toast } from "sonner"
import { createDeliveryOrder, getNextDONumber } from "@/app/actions/delivery-order"
import { useRouter } from "next/navigation"

const formSchema = z.object({
  doNumber: z.string().min(1, "Required"),
  date: z.string(),
  remarks: z.string().optional(),
  items: z.array(z.object({
    jobOrderItemId: z.string(),
    qtyDelivered: z.number().min(0.1),
    maxQty: z.number(),
    description: z.string()
  })).min(1, "Select at least one item")
})

export function DeliveryOrderDialog({ joId, joItems, customTrigger }: { 
  joId: string, 
  joItems: any[],
  customTrigger?: React.ReactNode 
}) {
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)
  const router = useRouter()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      doNumber: "",
      date: new Date().toISOString().split('T')[0],
      items: []
    }
  })

  React.useEffect(() => {
    if (open) {
      getNextDONumber().then(num => form.setValue("doNumber", num))
      // Pre-fill items with remaining balance > 0
      const itemsToDeliver = joItems
        .map(item => {
          const alreadyDelivered = (item.deliveryItems || []).reduce((sum: number, di: any) => sum + di.qtyDelivered, 0)
          const remaining = item.quantity - alreadyDelivered
          return {
            jobOrderItemId: item.id,
            qtyDelivered: remaining,
            maxQty: remaining,
            description: item.itemMaster.description
          }
        })
        .filter(i => i.maxQty > 0)
      
      form.setValue("items", itemsToDeliver)
    }
  }, [open, joItems, form])

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsPending(true)
    try {
      await createDeliveryOrder(joId, {
        doNumber: values.doNumber,
        date: new Date(values.date),
        remarks: values.remarks,
        items: values.items.map(i => ({
            jobOrderItemId: i.jobOrderItemId,
            qtyDelivered: i.qtyDelivered
        }))
      })
      toast.success("Delivery Order generated")
      setOpen(false)
      router.refresh()
    } catch {
      toast.error("Failed to generate DO")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button size="sm">Create DO</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white border-0 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col h-[80vh]">
            {/* HEADER */}
            <div className="bg-[#17686F] p-8 text-white flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <Truck className="h-6 w-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black uppercase tracking-tight">Prepare Delivery Order</DialogTitle>
                  <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1">Partial or Full Shipment Registry</p>
                </div>
              </div>
            </div>

            <div className="flex-1 p-8 space-y-8 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="doNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">DO Number</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                          <Input {...field} className="pl-12 h-12 rounded-xl border-slate-100 font-mono font-bold" />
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
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Shipment Date</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                          <Input type="date" {...field} className="pl-12 h-12 rounded-xl border-slate-100 font-bold" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Items to Deliver</label>
                <div className="space-y-3">
                    {form.watch("items").map((item, index) => (
                        <div key={item.jobOrderItemId} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <div className="flex-1">
                                <span className="text-xs font-black text-[#1D3534] block truncate">{item.description}</span>
                                <div className="flex items-center gap-2 mt-1">
                                    <Badge variant="outline" className="text-[9px] font-black bg-white border-slate-200">MAX: {item.maxQty}</Badge>
                                    {item.qtyDelivered === item.maxQty && (
                                        <Badge className="bg-emerald-500/10 text-emerald-600 border-0 text-[8px] font-black uppercase tracking-widest">Full Delivery</Badge>
                                    )}
                                </div>
                            </div>
                            <div className="w-32">
                                <input type="hidden" {...form.register(`items.${index}.jobOrderItemId`)} />
                                <input type="number" className="hidden" {...form.register(`items.${index}.maxQty`, { valueAsNumber: true })} />
                                <input type="hidden" {...form.register(`items.${index}.description`)} />
                                <FormField
                                  control={form.control}
                                  name={`items.${index}.qtyDelivered`}
                                  render={({ field: inputField }) => (
                                    <Input 
                                        type="number" 
                                        step="0.1"
                                        max={item.maxQty}
                                        value={inputField.value ?? ""}
                                        onChange={(e) => inputField.onChange(e.target.value === "" ? 0 : parseFloat(e.target.value))}
                                        className="h-10 rounded-xl border-slate-200 font-bold text-center text-xs"
                                    />
                                  )}
                                />
                            </div>
                        </div>
                    ))}
                    {form.watch("items").length === 0 && (
                        <div className="p-8 text-center bg-emerald-50 rounded-3xl border-2 border-dashed border-emerald-100">
                            <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-3" />
                            <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest">All Items Delivered</p>
                        </div>
                    )}
                </div>
              </div>

              <FormField
                control={form.control}
                name="remarks"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400">Shipment Remarks</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Container number, driver name, etc." className="min-h-[80px] rounded-xl border-slate-100 font-medium custom-scrollbar" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-12 flex-1 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400">Cancel</Button>
              <Button 
                type="submit" 
                disabled={isPending || form.watch("items").length === 0}
                className="h-12 flex-1 rounded-xl bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-[#17686F]/20 border-0"
              >
                {isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileText className="h-4 w-4 mr-2" />}
                Issue Delivery Order
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function Badge({ children, variant = "default", className = "" }: { children: React.ReactNode, variant?: "default" | "outline", className?: string }) {
    return (
        <span className={`px-2 py-0.5 rounded-full ${variant === 'outline' ? 'border' : ''} ${className}`}>
            {children}
        </span>
    )
}
