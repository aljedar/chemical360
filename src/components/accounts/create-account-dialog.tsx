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
import { Hash, Plus, AlignLeft, Layers, Tag, BookOpen, Network, ToggleRight, ToggleLeft } from "lucide-react"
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
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronsUpDown } from "lucide-react"

const formSchema = z.object({
  isMainCategory: z.boolean().default(false),
  parentId: z.string().optional(),
  accountNumber: z.string().optional(),
  name: z.string().min(1, "Account name is required"),
  type: z.string().min(1, "Type is required"),
  subType: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  crmClientId: z.string().optional(),
  crmSupplierId: z.string().optional()
}).superRefine((data, ctx) => {
  if (!data.isMainCategory && (!data.parentId || data.parentId === "none")) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please select a main category.",
      path: ["parentId"]
    });
  }
  if (data.isMainCategory && (!data.accountNumber || data.accountNumber.trim() === "")) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Account number is required for main categories (e.g., 4 digits).",
      path: ["accountNumber"]
    });
  }
});

type FormValues = z.infer<typeof formSchema>;

export function CreateAccountDialog({ 
  mainCategories = [],
  clients = [],
  suppliers = []
}: { 
  mainCategories?: any[];
  clients?: { id: string, name: string, email?: string | null, phone?: string | null, address?: string | null, clientCode?: string | null }[];
  suppliers?: { id: string, name: string, email?: string | null, phone?: string | null, address?: string | null, supplierCode?: string | null }[];
}) {
  const [open, setOpen] = React.useState(false)
  const [comboboxOpen, setComboboxOpen] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema as any),
    defaultValues: {
      isMainCategory: false,
      parentId: "",
      accountNumber: "",
      name: "",
      type: "ASSET",
      subType: "",
      email: "",
      phone: "",
      address: "",
      crmClientId: "",
      crmSupplierId: ""
    },
  })
  
  const isMainCategory = form.watch("isMainCategory");
  
  const selectedParentId = form.watch("parentId");
  const parent = selectedParentId && selectedParentId !== "none"
    ? mainCategories.find(c => c.id === selectedParentId)
    : undefined;
  const isCrmAccount = parent && (
    parent.accountNumber.startsWith("1205") || 
    parent.accountNumber.startsWith("1200") || 
    parent.accountNumber.startsWith("2205") || 
    parent.accountNumber.startsWith("2100")
  );

  // Auto-fill type based on parent
  React.useEffect(() => {
    if (parent) {
      form.setValue("type", parent.type);
      if (parent.subType) {
        form.setValue("subType", parent.subType);
      }
    }
  }, [parent, form]);

  const parentCode = parent?.accountNumber || "";
  const isDebtorCategory = parentCode.startsWith("1205") || parentCode.startsWith("1200");
  const isCreditorCategory = parentCode.startsWith("2205") || parentCode.startsWith("2100");

  const availableClients = React.useMemo(() => {
    if (isDebtorCategory) {
      return clients.filter(c => !c.clientCode);
    }
    if (isCreditorCategory) {
      return clients.filter(c => {
        const matchingSupplier = suppliers.find(s => s.name.toLowerCase() === c.name.toLowerCase() || (s.email && c.email && s.email.toLowerCase() === c.email.toLowerCase()));
        return !matchingSupplier || !matchingSupplier.supplierCode;
      });
    }
    return clients;
  }, [clients, suppliers, isDebtorCategory, isCreditorCategory]);

  const availableSuppliers = React.useMemo(() => {
    if (isCreditorCategory) {
      return suppliers.filter(s => !s.supplierCode);
    }
    if (isDebtorCategory) {
      return suppliers.filter(s => {
        const matchingClient = clients.find(c => c.name.toLowerCase() === s.name.toLowerCase() || (c.email && s.email && c.email.toLowerCase() === s.email.toLowerCase()));
        return !matchingClient || !matchingClient.clientCode;
      });
    }
    return suppliers;
  }, [clients, suppliers, isDebtorCategory, isCreditorCategory]);


  async function onSubmit(values: FormValues) {
    try {
      const res = await createLedgerAccount({
        name: values.name,
        type: values.type,
        subType: values.subType || undefined,
        parentId: values.isMainCategory ? undefined : values.parentId,
        accountNumber: values.isMainCategory ? values.accountNumber : undefined,
        email: values.email || undefined,
        phone: values.phone || undefined,
        address: values.address || undefined,
        crmClientId: values.crmClientId || undefined,
        crmSupplierId: values.crmSupplierId || undefined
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
      <DialogContent className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative shrink-0">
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

        <div className="p-10 bg-slate-50/50 overflow-y-auto flex-1">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-6">
              <div className="grid grid-cols-2 gap-6 bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100">
                
                <FormField
                  control={form.control as any}
                  name="isMainCategory"
                  render={({ field }) => (
                    <FormItem className="col-span-2 flex flex-row items-center justify-between rounded-xl border border-slate-100 p-4 bg-slate-50">
                      <div className="space-y-0.5">
                        <FormLabel className="text-sm font-bold text-slate-800">Create as Main Category?</FormLabel>
                        <FormDescription className="text-xs font-medium text-slate-500">
                          Enable this if you are creating a top-level category instead of a sub-ledger.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <button
                          type="button"
                          onClick={() => field.onChange(!field.value)}
                          className="flex items-center justify-center transition-all"
                        >
                          {field.value ? (
                            <ToggleRight className="h-10 w-10 text-[#17686F]" />
                          ) : (
                            <ToggleLeft className="h-10 w-10 text-slate-300" />
                          )}
                        </button>
                      </FormControl>
                    </FormItem>
                  )}
                />

                {!isMainCategory ? (
                  <FormField
                    control={form.control as any}
                    name="parentId"
                  render={({ field }) => (
                    <FormItem className="col-span-2 flex flex-col">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Network className="h-3 w-3 text-[#17686F]" /> Main Category (Parent)
                      </FormLabel>
                      <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              role="combobox"
                              aria-expanded={comboboxOpen}
                              className={cn(
                                "justify-between w-full rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 hover:bg-slate-50 font-bold text-xs",
                                !field.value && "text-slate-400 font-normal"
                              )}
                            >
                              {field.value
                                ? (() => {
                                    const c = mainCategories.find((cat) => cat.id === field.value);
                                    return c ? `${c.accountNumber} — ${c.name}` : "Select Main Category";
                                  })()
                                : "Select Main Category..."}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-[450px] p-0 rounded-xl border border-slate-100 shadow-xl bg-white z-[100]" align="start">
                          <Command filter={(value, search) => {
                            if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                            return 0;
                          }}>
                            <CommandInput placeholder="Search category name or code..." className="text-xs" />
                            <CommandEmpty className="text-xs p-4 text-center text-slate-500">No category found.</CommandEmpty>
                            <CommandGroup>
                              <CommandList className="max-h-[300px] overflow-y-auto">
                                {mainCategories.map((cat) => (
                                  <CommandItem
                                    key={cat.id}
                                    value={`${cat.accountNumber} ${cat.name}`}
                                    onSelect={() => {
                                      form.setValue("parentId", cat.id);
                                      form.setValue("crmClientId", "");
                                      form.setValue("crmSupplierId", "");
                                      setComboboxOpen(false);
                                    }}
                                    className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 aria-selected:bg-[#17686F]/5"
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4 text-[#17686F]",
                                        cat.id === field.value ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    <span className="font-mono text-[#17686F] mr-2">{cat.accountNumber}</span>
                                    {cat.name}
                                  </CommandItem>
                                ))}
                              </CommandList>
                            </CommandGroup>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <FormDescription className="text-[10px] ml-1 mt-1 font-semibold text-slate-400">
                        Select a category to automatically assign the next 8-digit code.
                      </FormDescription>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />
                ) : (
                  <FormField
                    control={form.control as any}
                    name="accountNumber"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                          <Hash className="h-3 w-3 text-[#17686F]" /> Main Category Code
                        </FormLabel>
                        <FormControl>
                          <Input placeholder="e.g. 1300" {...field} className={inputStyle} />
                        </FormControl>
                        <FormDescription className="text-[10px] text-slate-400 font-medium ml-1">
                          Enter the 4-digit code for the main category.
                        </FormDescription>
                        <FormMessage className="text-[10px] mt-1 ml-1" />
                      </FormItem>
                    )}
                  />
                )}
                
                <FormField
                  control={form.control as any}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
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
                  control={form.control as any}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Layers className="h-3 w-3 text-[#17686F]" /> Primary Type
                      </FormLabel>
                      <Select onValueChange={field.onChange} value={field.value} disabled={!isMainCategory}>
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
                  control={form.control as any}
                  name="subType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Tag className="h-3 w-3 text-[#17686F]" /> Classification (Optional)
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. CURRENT_ASSET" className={inputStyle} {...field} disabled={!isMainCategory} />
                      </FormControl>
                      <FormMessage className="text-red-500 font-bold text-[10px] uppercase" />
                    </FormItem>
                  )}
                />

                {isCrmAccount && (
                  <>
                    <div className="col-span-2 border-t border-slate-100 pt-4 mt-2">
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F]">CRM Link / Details</h3>
                    </div>

                    <FormField
                      control={form.control as any}
                      name="crmClientId"
                      render={({ field }) => (
                        <FormItem className="col-span-1">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                            Link to Existing Client (Optional)
                          </FormLabel>
                          <Select 
                            onValueChange={(val) => {
                              const actualVal = val === "new" ? "" : val;
                              field.onChange(actualVal);
                              if (actualVal) {
                                form.setValue("crmSupplierId", "");
                                const match = clients.find(item => item.id === actualVal);
                                if (match) {
                                  form.setValue("name", match.name);
                                  form.setValue("email", match.email || "");
                                  form.setValue("phone", match.phone || "");
                                  form.setValue("address", match.address || "");
                                }
                              } else {
                                form.setValue("name", "");
                                form.setValue("email", "");
                                form.setValue("phone", "");
                                form.setValue("address", "");
                              }
                            }} 
                            value={field.value || "new"}
                          >
                            <FormControl>
                              <SelectTrigger className={inputStyle}>
                                <SelectValue placeholder="Select Client..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl border border-slate-100 bg-white shadow-xl max-h-[250px] overflow-y-auto">
                              <SelectItem value="new" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">-- Select Client --</SelectItem>
                              {availableClients.map((item) => (
                                <SelectItem key={item.id} value={item.id} className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">
                                  {item.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control as any}
                      name="crmSupplierId"
                      render={({ field }) => (
                        <FormItem className="col-span-1">
                          <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">
                            Link to Existing Vendor (Optional)
                          </FormLabel>
                          <Select 
                            onValueChange={(val) => {
                              const actualVal = val === "new" ? "" : val;
                              field.onChange(actualVal);
                              if (actualVal) {
                                form.setValue("crmClientId", "");
                                const match = suppliers.find(item => item.id === actualVal);
                                if (match) {
                                  form.setValue("name", match.name);
                                  form.setValue("email", match.email || "");
                                  form.setValue("phone", match.phone || "");
                                  form.setValue("address", match.address || "");
                                }
                              } else {
                                form.setValue("name", "");
                                form.setValue("email", "");
                                form.setValue("phone", "");
                                form.setValue("address", "");
                              }
                            }} 
                            value={field.value || "new"}
                          >
                            <FormControl>
                              <SelectTrigger className={inputStyle}>
                                <SelectValue placeholder="Select Vendor..." />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="rounded-xl border border-slate-100 bg-white shadow-xl max-h-[250px] overflow-y-auto">
                              <SelectItem value="new" className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">-- Select Vendor --</SelectItem>
                              {availableSuppliers.map((item) => (
                                <SelectItem key={item.id} value={item.id} className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 focus:text-[#17686F]">
                                  {item.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={form.control as any}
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
                      control={form.control as any}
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
                      control={form.control as any}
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
