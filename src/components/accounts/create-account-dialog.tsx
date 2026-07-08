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
import { Hash, Plus, AlignLeft, Layers, Tag, BookOpen, Network } from "lucide-react"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription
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
  parentId: z.string().optional(),
  accountNumber: z.string().optional(),
  name: z.string().min(1, "Account name is required"),
  type: z.string().min(1, "Type is required"),
  subType: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional()
}).refine(data => {
  // If parentId is not set, accountNumber is required
  if (!data.parentId && !data.accountNumber) return false;
  return true;
}, {
  message: "Account code is required if this is a Main Category",
  path: ["accountNumber"]
})

type FormValues = z.infer<typeof formSchema>

export function CreateAccountDialog({ mainCategories = [] }: { mainCategories?: any[] }) {
  const [open, setOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      parentId: "none",
      accountNumber: "",
      name: "",
      type: "ASSET",
      subType: "",
      email: "",
      phone: "",
      address: ""
    },
  })
  
  const selectedParentId = form.watch("parentId");
  const parent = selectedParentId && selectedParentId !== "none"
    ? mainCategories.find(c => c.id === selectedParentId)
    : undefined;
  const isCrmAccount = parent && (parent.accountNumber.startsWith("1205") || parent.accountNumber.startsWith("2205"));

  // Auto-fill type based on parent
  React.useEffect(() => {
    if (parent) {
      form.setValue("type", parent.type);
      if (parent.subType) {
        form.setValue("subType", parent.subType);
      }
    }
  }, [parent, form]);


  async function onSubmit(values: FormValues) {
    try {
      const res = await createLedgerAccount({
        accountNumber: values.parentId !== "none" ? undefined : values.accountNumber,
        name: values.name,
        type: values.type,
        subType: values.subType || undefined,
        parentId: values.parentId !== "none" ? values.parentId : undefined,
        email: values.email || undefined,
        phone: values.phone || undefined,
        address: values.address || undefined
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
                   <p className="text-white/60 text-sm font-medium">Add a sub-ledger or new main category</p>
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
                  name="parentId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Network className="h-3 w-3 text-[#17686F]" /> Main Category (Parent)
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className={inputStyle}>
                            <SelectValue placeholder="Select Main Category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="max-h-64 rounded-xl border border-slate-100 bg-white shadow-xl">
                          <SelectItem value="none" className="font-bold text-xs text-[#17686F]">-- This is a new Main Category --</SelectItem>
                          {mainCategories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id} className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">
                              <span className="font-mono text-[#17686F]">{cat.accountNumber}</span>
                              {" — "}
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormDescription className="text-[10px] ml-1 mt-1 font-semibold text-slate-400">
                        Select a category to automatically assign the next 8-digit code.
                      </FormDescription>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

                {selectedParentId === "none" && (
                  <FormField
                    control={form.control}
                    name="accountNumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                          <Hash className="h-3 w-3 text-[#17686F]" /> 4-Digit Code
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 1101" className={inputStyle} {...field} />
                        </FormControl>
                        <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                      </FormItem>
                    )}
                  />
                )}
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className={selectedParentId !== "none" ? "col-span-2" : ""}>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <AlignLeft className="h-3 w-3 text-[#17686F]" /> Account Name
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Office Chairs" className={inputStyle} {...field} />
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
                      <Select onValueChange={field.onChange} value={field.value} disabled={selectedParentId !== "none"}>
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
                        <Input placeholder="e.g. CURRENT_ASSET" className={inputStyle} {...field} disabled={selectedParentId !== "none"} />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

                {isCrmAccount && (
                  <>
                    <div className="col-span-2 border-t border-slate-100 pt-4 mt-2">
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F]">CRM Details</h3>
                    </div>
                    
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem className="col-span-2">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                            Email Address
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. finance@company.com" className={inputStyle} {...field} />
                          </FormControl>
                          <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                            Phone Number
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. +971 4 123 4567" className={inputStyle} {...field} />
                          </FormControl>
                          <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="address"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                            Address
                          </FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. Dubai, UAE" className={inputStyle} {...field} />
                          </FormControl>
                          <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                        </FormItem>
                      )}
                    />
                  </>
                )}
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
