"use client"

import * as React from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Plus, Trash2, Truck, Calendar, Hash, FileText, AlertCircle, CheckCircle2, Loader2, User, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { SignatureSelector } from "@/components/signatures/signature-selector"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { createDeliveryOrder, getNextDONumber } from "@/app/actions/delivery-order"
import { useRouter } from "next/navigation"

const itemSchema = z.object({
  jobOrderItemId: z.string(),
  qtyDelivered: z.number().min(0),
  maxQty: z.number(),
  description: z.string()
})

const formSchema = z.object({
  jobOrderId: z.string().min(1, "Please select a job order"),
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

export function CreateDeliveryOrderBillingDialog({ jobOrders, customTrigger }: { 
  jobOrders: any[],
  customTrigger?: React.ReactNode 
}) {
  const [open, setOpen] = React.useState(false)
  const [comboboxOpen, setComboboxOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)
  const [authorizedByName, setAuthorizedByName] = React.useState("")
  const [authorizedBySignature, setAuthorizedBySignature] = React.useState<string | null>(null)
  const router = useRouter()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      jobOrderId: "",
      doNumber: "",
      date: new Date().toISOString().split('T')[0],
      items: []
    }
  })

  const { fields, replace } = useFieldArray({
    control: form.control,
    name: "items"
  })

  React.useEffect(() => {
    if (open) {
      getNextDONumber().then(num => form.setValue("doNumber", num))
    }
  }, [open, form])

  const onJobOrderChange = (joId: string) => {
    form.setValue("jobOrderId", joId)
    const jo = jobOrders.find(j => j.id === joId)
    
    if (jo && jo.items) {
      const itemsToDeliver = jo.items
        .map((item: any) => {
          const alreadyDelivered = (item.deliveryItems || []).reduce((sum: number, di: any) => sum + di.qtyDelivered, 0)
          const remaining = item.quantity - alreadyDelivered
          return {
            jobOrderItemId: item.id,
            qtyDelivered: remaining,
            maxQty: remaining,
            description: item.itemMaster?.description || "Unknown Item"
          }
        })
        .filter((i: any) => i.maxQty > 0)
      
      replace(itemsToDeliver)
    } else {
      replace([])
    }
  }

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const finalItems = values.items.filter(i => i.qtyDelivered > 0)
    if (finalItems.length === 0) {
      toast.error("You must deliver at least one item with quantity > 0")
      return
    }

    setIsPending(true)
    try {
      await createDeliveryOrder(values.jobOrderId, {
        doNumber: values.doNumber,
        date: new Date(values.date),
        remarks: values.remarks,
        authorizedByName,
        authorizedBySignature: authorizedBySignature || undefined,
        items: finalItems.map(i => ({
            jobOrderItemId: i.jobOrderItemId,
            qtyDelivered: i.qtyDelivered
        }))
      })
      toast.success("Delivery Order & Auto-Invoice Generated!")
      setOpen(false)
      form.reset()
      router.refresh()
    } catch {
      toast.error("Failed to generate DO")
    } finally {
      setIsPending(false)
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button size="sm">Create DO</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative flex-shrink-0">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Truck className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <DialogTitle className="text-2xl font-black tracking-tight">Prepare Delivery Order</DialogTitle>
                   <p className="text-white/60 text-sm font-medium">Automatically generates Tax Invoice on dispatch</p>
                </div>
             </div>
           </div>
        </div>

        <div className="flex-1 overflow-y-auto scrollbar-hide p-10 bg-slate-50/50">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              
              <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                <FormField
                  control={form.control}
                  name="jobOrderId"
                  render={({ field }) => (
                    <FormItem className="space-y-2 flex flex-col">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <User className="h-3 w-3 text-[#17686F]" /> Source Job Order
                      </FormLabel>
                      <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={comboboxOpen}
                              className={cn(
                                inputStyle,
                                "w-full justify-between hover:bg-slate-50",
                                !field.value && "text-slate-500 font-normal"
                              )}
                            >
                              {field.value
                                ? `${jobOrders.find(jo => jo.id === field.value)?.jobOrderNumber || `JO-${field.value.slice(0, 8).toUpperCase()}`} - ${jobOrders.find(jo => jo.id === field.value)?.client?.name || jobOrders.find(jo => jo.id === field.value)?.quotation?.enquiry?.client?.name || "No Client"}`
                                : "Search reference job order..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 rounded-2xl border border-slate-100 bg-white shadow-2xl z-[9999]" align="start">
                          <Command className="bg-white rounded-2xl">
                            <CommandInput placeholder="Search by JO ID or Client Name..." className="h-12 border-none ring-0 focus:ring-0" />
                            <CommandEmpty className="py-6 text-center text-sm font-medium text-slate-500">No job order found.</CommandEmpty>
                            <CommandGroup className="max-h-[300px] overflow-auto p-2 custom-scrollbar">
                              {jobOrders.map((jo) => {
                                const labelText = `${jo.jobOrderNumber || `JO-${jo.id.slice(0,8).toUpperCase()}`} - ${jo.client?.name || jo.quotation?.enquiry?.client?.name || "No Client"}`
                                return (
                                <CommandItem
                                  value={`${jo.id} ${labelText}`}
                                  key={jo.id}
                                  onSelect={() => {
                                    onJobOrderChange(jo.id)
                                    setComboboxOpen(false)
                                  }}
                                  className="rounded-xl px-4 py-3 cursor-pointer mb-1 hover:bg-[#17686F]/5 aria-selected:bg-[#17686F]/5 aria-selected:text-[#17686F]"
                                >
                                  <Check
                                    className={cn(
                                      "mr-3 h-4 w-4",
                                      jo.id === field.value ? "opacity-100 text-[#17686F]" : "opacity-0"
                                    )}
                                  />
                                  <span className="font-bold text-xs">{labelText}</span>
                                </CommandItem>
                                )
                              })}
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
              </div>

              {form.watch("jobOrderId") && (
                <>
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
                              <Input {...field} className="pl-12 h-12 rounded-xl border-slate-100 font-mono font-bold text-xs text-[#1D3534]" />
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
                      <Truck className="h-4 w-4" /> Items to Deliver
                    </div>
                    
                    {fields.length === 0 ? (
                      <div className="p-8 text-center bg-emerald-50 rounded-3xl border-2 border-dashed border-emerald-100">
                          <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-3" />
                          <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest">All Items Fully Delivered</p>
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

                  <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                    <SignatureSelector 
                      value={authorizedByName} 
                      onChange={setAuthorizedByName} 
                      onSignatureChange={setAuthorizedBySignature}
                      className="bg-slate-50 border-slate-100 h-12 text-xs font-bold text-[#1D3534]"
                      label="Authorized Person"
                      previewLabel="Signature Upload"
                    />
                  </div>
                  
                  {Object.keys(form.formState.errors).length > 0 && (
                    <div className="p-4 bg-red-50 text-red-600 rounded-xl text-xs font-mono overflow-auto">
                      {JSON.stringify(form.formState.errors, null, 2)}
                    </div>
                  )}
                </>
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
                   disabled={isPending || fields.length === 0}
                   className="h-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3 px-8"
                >
                  {isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin opacity-70" />
                      Processing...
                    </>
                  ) : (
                    <>
                      {authorizedBySignature ? "Authorize & Submit" : "Save as Draft"}
                      <ArrowRight className="w-4 h-4 opacity-70" />
                    </>
                  )}
                </Button>
              </div>

            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
