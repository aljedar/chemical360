/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { addStock } from "@/app/actions/stock"
import { Plus, Info, ArrowUpRight, Package, Hash, Check } from "lucide-react"
import { toast } from "sonner"

const formSchema = z.object({
  material: z.string().min(1, "Material is required"),
  quantity: z.number().min(1, "Quantity must be at least 1"),
})

export function AddStockDialog({ materials, customTrigger }: { materials: string[], customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      material: "",
      quantity: 0,
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const formData = new FormData()
    formData.append("material", values.material)
    formData.append("quantity", values.quantity.toString())

    const result = await addStock(formData)
    if (result.success) {
      toast.success("Stock added successfully")
      setOpen(false)
      form.reset()
    } else {
      toast.error("Failed to add stock")
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button 
            className="rounded-xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all"
          >
            <Plus className="h-5 w-5" /> Add Stock
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
           {/* DECORATIVE ELEMENTS */}
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <ArrowUpRight className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Add Stock</h2>
                   <p className="text-white/60 text-sm font-medium">Stock Inventory Hub // Receipt Process</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-6">
              <FormField
                control={form.control}
                name="material"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                      <Package className="h-3 w-3 text-[#17686F]" /> Select Material SKU
                    </FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={inputStyle}>
                          <SelectValue placeholder="Choose Material SKU..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-xl">
                         {materials.map((m) => (
                           <SelectItem key={m} value={m} className="focus:bg-[#17686F]/5 focus:text-[#17686F] cursor-pointer">
                             {m}
                           </SelectItem>
                         ))}
                       </SelectContent>
                    </Select>
                    <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="quantity"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                      <Hash className="h-3 w-3 text-[#17686F]" /> Receipt Quantity
                    </FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        placeholder="ENTER UNITS..." 
                        className={inputStyle} 
                        {...field}
                        onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                      />
                    </FormControl>
                    <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                  </FormItem>
                )}
              />

              <div className="pt-8 flex gap-4">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-2xl h-14 uppercase font-black text-[10px] tracking-widest text-slate-400 hover:text-[#1D3534] transition-all"
                >
                   Discard
                </Button>
                <Button 
                  type="submit" 
                  className="flex-[2] rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3"
                >
                   <Check className="h-5 w-5" /> Update Stock
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
