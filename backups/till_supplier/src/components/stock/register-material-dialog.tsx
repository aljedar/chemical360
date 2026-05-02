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
import { Input } from "@/components/ui/input"
import { registerMaterial } from "@/app/actions/stock"
import { Plus, Info, Package, Check, Tag } from "lucide-react"
import { toast } from "sonner"

const formSchema = z.object({
  name: z.string().min(1, "Material name is required"),
})

export function RegisterMaterialDialog({ customTrigger }: { customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const formData = new FormData()
    formData.append("name", values.name)

    const result = await registerMaterial(formData)
    if (result.success) {
      toast.success("Material registered successfully")
      setOpen(false)
      form.reset()
    } else {
      toast.error("Failed to register material")
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button 
            className="rounded-xl h-12 bg-white border border-slate-100 text-slate-400 font-bold uppercase tracking-widest text-[11px] px-8 hover:text-[#17686F] hover:border-[#17686F]/30 hover:bg-white transition-all shadow-sm"
          >
            <Plus className="h-5 w-5 mr-3" /> Register SKU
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
                   <Package className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Register SKU</h2>
                   <p className="text-white/60 text-sm font-medium">Material Catalog Entry // Global Registry</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-10">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                      <Tag className="h-3 w-3 text-[#17686F]" /> Material Descriptor
                    </FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="e.g. Aluminum 6061-T6" 
                        className={inputStyle} 
                        {...field} 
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
                   <Check className="h-5 w-5" /> Finalize Registry
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
