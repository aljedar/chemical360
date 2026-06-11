"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Hash, Plus, AlignLeft, Layers, Tag, BookOpen } from "lucide-react"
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
import { createLedgerAccount } from "@/app/actions/accounting"
import { toast } from "sonner"

const formSchema = z.object({
  accountNumber: z.string().min(1, "Account number is required"),
  name: z.string().min(1, "Account name is required"),
  type: z.string().min(1, "Type is required"),
  subType: z.string().optional()
})

type FormValues = z.infer<typeof formSchema>

export function CreateAccountDialog() {
  const [open, setOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      accountNumber: "",
      name: "",
      type: "ASSET",
      subType: ""
    },
  })

  async function onSubmit(values: FormValues) {
    try {
      const res = await createLedgerAccount({
        accountNumber: values.accountNumber,
        name: values.name,
        type: values.type,
        subType: values.subType || undefined
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      toast.success("Account created successfully")
      setOpen(false)
      form.reset()
    } catch (error) {
      toast.error("Failed to create account")
      console.error(error)
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-xl h-12 bg-[#17686F] hover:bg-[#125359] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all">
          <Plus className="h-5 w-5" /> Add Account
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <BookOpen className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">New Ledger Account</h2>
                   <p className="text-white/60 text-sm font-medium">Add a new account to the Chart of Accounts</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-10 bg-slate-50/50">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-2 gap-6 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                <FormField
                  control={form.control}
                  name="accountNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Hash className="h-3 w-3 text-[#17686F]" /> Account Code
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. 10000000" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <AlignLeft className="h-3 w-3 text-[#17686F]" /> Account Name
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Cash in Bank" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Layers className="h-3 w-3 text-[#17686F]" /> Primary Type
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className={inputStyle}>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-xl border border-slate-100 bg-white shadow-xl">
                          <SelectItem value="ASSET" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">ASSET</SelectItem>
                          <SelectItem value="LIABILITY" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">LIABILITY</SelectItem>
                          <SelectItem value="EQUITY" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">EQUITY</SelectItem>
                          <SelectItem value="REVENUE" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">REVENUE</SelectItem>
                          <SelectItem value="EXPENSE" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">EXPENSE</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="subType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Tag className="h-3 w-3 text-[#17686F]" /> Classification (Optional)
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. CURRENT_ASSET" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
              </div>

              <div className="pt-4 flex justify-end gap-4">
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
                   className="h-12 rounded-2xl bg-[#17686F] hover:bg-[#125359] text-white font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0 px-8"
                >
                   Save Account
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
