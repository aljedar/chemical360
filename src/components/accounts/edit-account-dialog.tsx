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
import { Hash, AlignLeft, Layers, Tag, BookOpen, Edit2 } from "lucide-react"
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
import { updateLedgerAccount } from "@/app/actions/accounting"
import { toast } from "sonner"
import { Switch } from "@/components/ui/switch"

const formSchema = z.object({
  accountNumber: z.string().min(1, "Account number is required"),
  name: z.string().min(1, "Account name is required"),
  type: z.string().min(1, "Type is required"),
  subType: z.string().optional(),
  isActive: z.boolean().default(true)
})

type FormValues = z.infer<typeof formSchema>

export function EditAccountDialog({ account }: { account: any }) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      accountNumber: account.accountNumber || "",
      name: account.name || "",
      type: account.type || "ASSET",
      subType: account.subType || "",
      isActive: account.isActive ?? true
    },
  })

  // Update form if account changes
  React.useEffect(() => {
    form.reset({
      accountNumber: account.accountNumber || "",
      name: account.name || "",
      type: account.type || "ASSET",
      subType: account.subType || "",
      isActive: account.isActive ?? true
    })
  }, [account, form])

  async function onSubmit(values: FormValues) {
    try {
      const res = await updateLedgerAccount(account.id, {
        accountNumber: values.accountNumber,
        name: values.name,
        type: values.type,
        subType: values.subType || undefined,
        isActive: values.isActive
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      toast.success("Account updated successfully")
      setOpen(false)
    } catch (error) {
      toast.error("Failed to update account")
      console.error(error)
    }
  }

  const inputStyle = "rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors">
           <Edit2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-blue-600 to-blue-900 p-8 text-white relative">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Edit2 className="h-6 w-6 text-blue-200" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Edit Ledger Account</h2>
                   <p className="text-white/60 text-sm font-medium">Update details for {account.accountNumber} - {account.name}</p>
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
                        <Hash className="h-3 w-3 text-blue-600" /> Account Code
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
                        <AlignLeft className="h-3 w-3 text-blue-600" /> Account Name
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
                        <Layers className="h-3 w-3 text-blue-600" /> Primary Type
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className={inputStyle}>
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-xl border border-slate-100 bg-white shadow-xl">
                          <SelectItem value="ASSET" className="font-bold text-xs cursor-pointer focus:bg-blue-50 focus:text-blue-600">ASSET</SelectItem>
                          <SelectItem value="LIABILITY" className="font-bold text-xs cursor-pointer focus:bg-blue-50 focus:text-blue-600">LIABILITY</SelectItem>
                          <SelectItem value="EQUITY" className="font-bold text-xs cursor-pointer focus:bg-blue-50 focus:text-blue-600">EQUITY</SelectItem>
                          <SelectItem value="REVENUE" className="font-bold text-xs cursor-pointer focus:bg-blue-50 focus:text-blue-600">REVENUE</SelectItem>
                          <SelectItem value="EXPENSE" className="font-bold text-xs cursor-pointer focus:bg-blue-50 focus:text-blue-600">EXPENSE</SelectItem>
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
                        <Tag className="h-3 w-3 text-blue-600" /> Classification (Optional)
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. CURRENT_ASSET" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="isActive"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-xl border border-slate-100 bg-white p-4 col-span-2 shadow-sm">
                      <div className="space-y-0.5">
                        <FormLabel className="text-xs font-black uppercase tracking-widest text-[#1D3534]">Active Status</FormLabel>
                        <p className="text-[11px] text-slate-400 font-medium">Inactive accounts will be hidden from selection menus.</p>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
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
                   className="h-12 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold uppercase text-[11px] tracking-widest shadow-xl shadow-blue-600/30 transition-all border-0 px-8"
                >
                   Save Changes
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
