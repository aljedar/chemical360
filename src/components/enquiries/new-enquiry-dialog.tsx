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
import { Plus, MessageSquare, User, FileText, Check } from "lucide-react"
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
      <DialogContent className="max-w-md bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
           {/* DECORATIVE ELEMENTS */}
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <MessageSquare className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">New Enquiry</h2>
                   <p className="text-white/60 text-sm font-medium">Initialize manufacturing requirement</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                      <User className="h-3 w-3 text-[#17686F]" /> Select Client Account
                    </FormLabel>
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
                    <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                      <FileText className="h-3 w-3 text-[#17686F]" /> Detailed Description
                    </FormLabel>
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
              <div className="pt-6 flex gap-4">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-2xl h-14 uppercase font-black text-[10px] tracking-widest text-slate-400 hover:text-[#1D3534] transition-all"
                >
                   Discard
                </Button>
                <Button type="submit" className="flex-[2] rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 group gap-2">
                   <Check className="h-5 w-5" /> Initialize Enquiry
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
