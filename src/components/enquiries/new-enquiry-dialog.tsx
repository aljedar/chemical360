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
import { Textarea } from "@/components/ui/textarea"
import { createEnquiry } from "@/app/actions/enquiry"
import { Plus } from "lucide-react"
import { toast } from "sonner"

const formSchema = z.object({
  clientId: z.string().min(1, "Please select a client"),
  description: z.string().min(10, "Description must be at least 10 characters"),
})

interface NewEnquiryDialogProps {
  clients: { id: string; name: string }[]
  customTrigger?: React.ReactNode
}

export function NewEnquiryDialog({ clients, customTrigger }: NewEnquiryDialogProps) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      clientId: "",
      description: "",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const formData = new FormData()
    formData.append("clientId", values.clientId)
    formData.append("description", values.description)

    const result = await createEnquiry(formData)
    if (result.success) {
      toast.success("Enquiry created successfully")
      setOpen(false)
      form.reset()
    } else {
      toast.error("Failed to create enquiry")
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button 
            className="rounded-xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all"
          >
            <Plus className="h-5 w-5" /> New Enquiry
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="rounded-[2rem] sm:max-w-md border border-slate-100 bg-white p-0 shadow-2xl overflow-visible">
        <div className="p-10">
          <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
            <DialogTitle className="text-2xl font-extrabold tracking-tight text-[#1D3534]">New Enquiry</DialogTitle>
            <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Initialize manufacturing requirement</p>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400">Select Client Account</FormLabel>
                        <Select 
                          onValueChange={field.onChange} 
                          value={field.value || ""}
                        >
                          <FormControl>
                          <SelectTrigger className="rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all cursor-pointer font-bold uppercase text-[10px] tracking-widest">
                            <SelectValue placeholder="CHOOSE FROM REGISTRY..." />
                          </SelectTrigger>
                          </FormControl>
                          <SelectContent className="rounded-xl border border-slate-100 bg-white text-[#1D3534] shadow-xl">
                             {clients?.map((client) => (
                               <SelectItem 
                                 key={client.id} 
                                 value={client.id} 
                                 className="focus:bg-[#17686F]/5 focus:text-[#17686F] cursor-pointer uppercase text-[10px] font-bold tracking-widest py-3"
                               >
                                 {client.name}
                               </SelectItem>
                             ))}
                          </SelectContent>
                        </Select>
                    <FormMessage className="text-rose-500 font-bold text-[10px] uppercase tracking-widest pt-1" />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400">Detailed Description</FormLabel>
                    <FormControl>
                      <Textarea 
                        placeholder="SPECIFY MATERIAL, QUANTITY, AND REQUIREMENTS..." 
                        className="rounded-xl resize-none h-32 bg-white border border-slate-100 focus:border-[#17686F]/30 focus:ring-[#17686F]/5 text-[#1D3534] transition-all font-bold pt-4 placeholder:text-slate-300" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage className="text-rose-500 font-bold text-[10px] uppercase tracking-widest pt-1" />
                  </FormItem>
                )}
              />
              <div className="pt-6">
                <Button type="submit" className="w-full rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 group">
                   Create Enquiry <Plus className="ml-3 h-4 w-4 opacity-100 transition-all" />
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
