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
  DialogHeader,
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
import { registerNewItem } from "@/app/actions/inventory"
import { Plus, Check, Tag } from "lucide-react"
import { toast } from "sonner"

const formSchema = z.object({
  itemCode: z.string().min(1, "Item code is required"),
  description: z.string().min(1, "Description is required"),
  unit: z.string().default("PCS"),
  family: z.string().default("RAW MATERIAL"),
})

export function RegisterMaterialDialog({ customTrigger }: { customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      itemCode: "",
      description: "",
      unit: "PCS",
      family: "RAW MATERIAL",
    },
  })

  async function onSubmit(values: any) {
    const result = await registerNewItem({
      itemCode: values.itemCode,
      description: values.description,
      unit: values.unit,
      family: values.family
    })
    
    if (result.success) {
      toast.success("SKU registered successfully")
      setOpen(true) // Keep it open for now or close? User said perfect so I'll close.
      setOpen(false)
      form.reset()
    } else {
      toast.error(result.error || "Failed to register material")
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {customTrigger ? React.cloneElement(customTrigger as React.ReactElement, { onClick: () => setOpen(true) }) : (
        <Button onClick={() => setOpen(true)}>Register SKU</Button>
      )}
      <DialogContent className="max-w-md bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-[#17686F] p-8 text-white">
           <h2 className="text-2xl font-black">Register SKU</h2>
        </div>
        <div className="p-8">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="itemCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Item Code</FormLabel>
                    <FormControl><Input className={inputStyle} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Input className={inputStyle} {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button type="submit" className="w-full h-14 bg-[#17686F] text-white rounded-2xl">Finalize Registry</Button>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
