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
import { Input } from "@/components/ui/input"
import { registerMaterial } from "@/app/actions/stock"
import { Plus, Info, Package } from "lucide-react"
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
      <DialogContent className="p-0 border-0 max-w-md bg-white shadow-2xl rounded-[2rem] overflow-hidden">
        <div className="flex flex-col h-full">
          <div className="pl-10 pr-20 py-10 border-b border-slate-50 flex items-center justify-between bg-[#F8F9FA]/50">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#17686F] text-white flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                 <Package className="h-6 w-6" />
              </div>
              <div>
                <DialogTitle className="text-3xl font-extrabold tracking-tight text-[#1D3534]">
                  New SKU
                </DialogTitle>
                <div className="flex items-center gap-2 mt-1">
                   <Info className="h-3.5 w-3.5 text-slate-400" />
                   <p className="text-[10px] font-bold uppercase tracking-widest text-[#17686F]">
                      Material Catalog Entry // Global Registry
                   </p>
                </div>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-10">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Material Descriptor</FormLabel>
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

              <div className="pt-6 grid grid-cols-2 gap-6 border-t border-slate-50">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-14 font-bold uppercase text-[11px] tracking-widest text-slate-300 hover:text-[#2D3436] transition-all"
                >
                  Discard
                </Button>
                <Button 
                  type="submit" 
                  className="h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3"
                >
                   Finalize Registry
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
