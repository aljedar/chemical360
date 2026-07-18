"use client"

import * as React from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Truck, Calendar, Hash, CheckCircle2, Loader2, Edit3, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { toast } from "sonner"
import { reviseDeliveryOrder } from "@/app/actions/delivery-order"
import { useRouter } from "next/navigation"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"
import { Label } from "@/components/ui/label"

const itemSchema = z.object({
  jobOrderItemId: z.string(),
  qtyDelivered: z.number().min(0),
  maxQty: z.number(),
  description: z.string()
})

const formSchema = z.object({
  doNumber: z.string().min(1, "Required"),
  date: z.string(),
  remarks: z.string().optional(),
  items: z.array(itemSchema)
})

function Badge({ children, variant = "default", className = "" }: { children: React.ReactNode, variant?: "default" | "outline", className?: string }) {
  return (
    <span className={`px-2 py-0.5 rounded-full ${variant === 'outline' ? 'border' : ''} ${className}`}>
        {children}
    </span>
  )
}

export function EditDeliveryOrderDialog({ existingDo, admins = [], customTrigger }: { 
  existingDo: any,
  admins?: any[],
  customTrigger?: React.ReactNode 
}) {
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)
  const router = useRouter()

  const [authorizedByUserId, setAuthorizedByUserId] = React.useState(() => {
    if (existingDo.authorizedByName) {
      const match = admins.find((a: any) => a.name === existingDo.authorizedByName)
      if (match) return match.id
    }
    return ""
  })
  const selectedAdmin = admins.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || existingDo.authorizedByName || ""
  const signatureImage = authorizedByUserId ? `/signatures/${authorizedByUserId}.png` : (existingDo.authorizedBySignature || null)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      doNumber: existingDo.doNumber,
      date: new Date(existingDo.date).toISOString().split('T')[0],
      remarks: existingDo.remarks || "",
      items: []
    }
  })

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "items"
  })

  React.useEffect(() => {
    if (open && existingDo) {
      const itemsToDeliver = existingDo.jobOrder.items
        .map((item: any) => {
          // Calculate already delivered EXCEPT for what's in this current DO
          const alreadyDelivered = (item.deliveryItems || []).reduce((sum: number, di: any) => {
             if (di.deliveryOrderId === existingDo.id) return sum;
             return sum + di.qtyDelivered;
          }, 0)
          const remaining = item.quantity - alreadyDelivered
          
          const currentDeliveryItem = existingDo.items.find((di: any) => di.jobOrderItemId === item.id)
          
          return {
            jobOrderItemId: item.id,
            qtyDelivered: currentDeliveryItem ? currentDeliveryItem.qtyDelivered : 0,
            maxQty: remaining,
            description: item.itemMaster?.description || "Unknown Item"
          }
        })
        .filter((i: any) => i.maxQty > 0 || i.qtyDelivered > 0)
      
      replace(itemsToDeliver)
    }
  }, [open, existingDo, replace])

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const finalItems = values.items.filter(i => i.qtyDelivered > 0)
    
    setIsPending(true)
    try {
      await reviseDeliveryOrder(
        existingDo.id,
        finalItems.map(i => ({
            jobOrderItemId: i.jobOrderItemId,
            qtyDelivered: i.qtyDelivered
        })),
        {
          date: new Date(values.date),
          remarks: values.remarks,
          authorizedByName: authorizedName,
          authorizedBySignature: signatureImage || undefined
        }
      )
      toast.success(existingDo.status === "DRAFT" ? "Draft Updated!" : "Delivery Order Revised!")
      setOpen(false)
      router.refresh()
    } catch {
      toast.error("Failed to update DO")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button size="icon" variant="ghost"><Edit3 className="h-4 w-4" /></Button>}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative flex-shrink-0">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Edit3 className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <DialogTitle className="text-2xl font-black tracking-tight">
                     {existingDo.status === "DRAFT" ? "Edit Draft DO" : "Revise Delivery Order"}
                   </DialogTitle>
                   <p className="text-white/60 text-sm font-medium">
                     {existingDo.status === "DRAFT" ? "Update draft quantities and remarks in-place" : "Creates a new revision of this document"}
                   </p>
                </div>
             </div>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide p-10 bg-slate-50/50">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <div className="grid grid-cols-2 gap-6 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                <FormField
                  control={form.control}
                  name="doNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">DO Number</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                          <Input {...field} disabled className="pl-12 h-12 rounded-xl border-slate-100 font-mono font-bold text-xs text-[#1D3534] bg-slate-50" />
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
                          <Input type="date" {...field} className="pl-12 h-12 rounded-xl border-slate-100 font-bold text-xs text-[#1D3534]" />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 space-y-4">
                <div className="text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                  <Truck className="h-4 w-4" /> Items
                </div>
                
                {fields.length === 0 ? (
                  <div className="p-8 text-center bg-emerald-50 rounded-3xl border-2 border-dashed border-emerald-100">
                      <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-3" />
                      <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest">No Items Found</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                      {fields.map((field, index) => {
                          const item = form.watch(`items.${index}`)
                          return (
                            <div key={field.id} className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100">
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
                          )
                      })}
                  </div>
                )}
              </div>

              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                <FormField
                  control={form.control}
                  name="remarks"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Shipment Remarks</FormLabel>
                      <FormControl>
                        <Textarea {...field} placeholder="Container number, driver name, etc." className="min-h-[80px] rounded-xl border-slate-100 font-medium text-xs custom-scrollbar" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-2 gap-6 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Authorized Person</Label>
                  <Select value={authorizedByUserId} onValueChange={setAuthorizedByUserId}>
                    <SelectTrigger className="rounded-xl h-12 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                      <SelectValue placeholder="SELECT AUTHORIZED PERSON..." />
                    </SelectTrigger>
                    <SelectContent>
                      {admins && admins.length > 0 && (
                        <SelectGroup>
                          <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                          {admins.map((u: any) => (
                            <SelectItem key={u.id} value={u.id}>
                              {u.name || u.email}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      )}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Signature Upload</Label>
                  <div className="h-12 w-full bg-slate-50/50 rounded-xl border border-dashed border-slate-300 flex items-center justify-center overflow-hidden relative transition-colors">
                     {signatureImage ? (
                       <img src={signatureImage} alt="Signature" className="h-full w-auto object-contain mix-blend-multiply" />
                     ) : (
                       <div className="flex items-center gap-2 text-slate-400 opacity-60">
                         <Plus className="h-4 w-4 text-[#17686F]" />
                         <span className="text-[10px] font-black uppercase tracking-widest">Select an approver</span>
                       </div>
                     )}
                  </div>
                </div>
              </div>
              
              {Object.keys(form.formState.errors).length > 0 && (
                <div className="p-4 bg-red-50 text-red-600 rounded-xl text-xs font-mono overflow-auto">
                  {JSON.stringify(form.formState.errors, null, 2)}
                </div>
              )}

              <div className="pt-4 flex justify-end gap-4 pb-10">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-12 font-bold uppercase text-[11px] tracking-widest text-slate-400 hover:text-[#2D3436] transition-all px-8 rounded-2xl"
                >
                  Cancel
                </Button>
                <Button 
                   type="submit" 
                   disabled={isPending}
                   className="h-12 rounded-2xl bg-[#17686F] hover:bg-[#17686F]/90 text-white font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3 px-8"
                >
                   {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Edit3 className="h-4 w-4" />}
                   {existingDo.status === "DRAFT" ? "Save Draft Changes" : "Create Revision"}
                </Button>
              </div>

            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
