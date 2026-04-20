/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { CalendarIcon, Plus, Info, Briefcase } from "lucide-react"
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
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { createManualJobOrder } from "@/app/actions/job-order"
import { toast } from "sonner"

const formSchema = z.object({
  quotationId: z.string().min(1, "Please select a quotation"),
  assignedTo: z.string().optional(),
  startDate: z.date().optional(),
  status: z.string().min(1, "Please select a status"),
})

interface CreateJobOrderDialogProps {
  quotations: { 
    id: string; 
    enquiry: { 
      enquiryNumber: string;
      client: { name: string };
    } 
  }[]
  customTrigger?: React.ReactNode
}

export function CreateJobOrderDialog({ quotations, customTrigger }: CreateJobOrderDialogProps) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      quotationId: "",
      assignedTo: "",
      status: "OPEN",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await createManualJobOrder({
        quotationId: values.quotationId,
        assignedTo: values.assignedTo,
        startDate: values.startDate,
        status: values.status,
      })
      toast.success("Job Order initialized")
      setOpen(false)
      form.reset()
    } catch (error) {
      toast.error("Process Failed")
      console.error(error)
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
            <Plus className="h-5 w-5" /> Initialize Job Order
          </Button>
        )}
      </DialogTrigger>
      
      <DialogContent className="p-0 border-0 max-w-2xl bg-white shadow-2xl rounded-[2rem] overflow-hidden">
        <div className="flex flex-col h-full">
          <div className="px-10 py-10 border-b border-slate-50 flex items-center justify-between bg-[#F8F9FA]/50">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#17686F] text-white flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                 <Briefcase className="h-6 w-6" />
              </div>
              <div>
                <DialogTitle className="text-3xl font-extrabold tracking-tight text-[#1D3534]">
                   Job Order
                </DialogTitle>
                <div className="flex items-center gap-2 mt-1">
                   <Info className="h-3.5 w-3.5 text-slate-400" />
                   <p className="text-[10px] font-bold uppercase tracking-widest text-[#17686F]">
                      System Dispatch Protocol // Manufacturing Active
                   </p>
                </div>
              </div>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="p-10 space-y-10">
              <FormField
                control={form.control}
                name="quotationId"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Reference Quote Registry</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger className={inputStyle}>
                          <SelectValue placeholder="SELECT VALIDATED QUOTE..." />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl min-w-[300px]">
                        {quotations.map((q) => (
                          <SelectItem key={q.id} value={q.id} className="p-3 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">
                            {q.enquiry.enquiryNumber} — {q.enquiry.client.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-10">
                <FormField
                  control={form.control}
                  name="assignedTo"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Lead Personnel</FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="ASSIGN TO..." 
                          className={inputStyle} 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="status"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Lifecycle Status</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger className={inputStyle}>
                            <SelectValue placeholder="STATUS..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white border-slate-100 rounded-xl text-slate-600 font-bold text-xs shadow-xl">
                          <SelectItem value="OPEN" className="p-3 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">OPEN PROTOCOL</SelectItem>
                          <SelectItem value="IN_PROGRESS" className="p-3 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">PRODUCTION ACTIVE</SelectItem>
                          <SelectItem value="QC_REVIEW" className="p-3 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">QUALITY AUDIT</SelectItem>
                          <SelectItem value="COMPLETED" className="p-3 hover:bg-[#17686F]/5 focus:bg-[#17686F]/5 transition-colors">COMPLETED</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem className="flex flex-col space-y-3">
                    <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Deployment Date</FormLabel>
                    <Popover>
                      <FormControl>
                        <PopoverTrigger 
                          type="button"
                          className={cn(
                            inputStyle,
                            "w-full text-left inline-flex items-center justify-start",
                            !field.value && "text-slate-300"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>CHOOSE CALENDAR DATE...</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 text-slate-300" />
                        </PopoverTrigger>
                      </FormControl>
                      <PopoverContent className="w-auto p-0 rounded-2xl border border-slate-100 shadow-2xl" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={field.onChange}
                          disabled={(date) => date < new Date("1900-01-01")}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                    <FormMessage className="text-red-500 font-bold text-[10px] ml-1" />
                  </FormItem>
                )}
              />

              <div className="pt-8 grid grid-cols-2 gap-6 border-t border-slate-50">
                <Button 
                  type="button" 
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-14 font-bold uppercase text-[11px] tracking-widest text-slate-300 hover:text-[#2D3436] transition-all"
                >
                  Discard Request
                </Button>
                <Button 
                  type="submit" 
                  className="h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 gap-3"
                >
                   Initialize Order
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
