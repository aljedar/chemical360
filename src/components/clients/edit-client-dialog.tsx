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
  DialogTrigger 
} from "@/components/ui/dialog"
import { Building2, Edit3, Globe, Mail, Phone, Tag, Globe2, Check, ShieldCheck } from "lucide-react"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { updateClient } from "@/app/actions/client"
import { toast } from "sonner"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { COUNTRIES, getFlagUrl } from "@/lib/countries"

const INDUSTRIES = [
  "Construction",
  "Infrastructure",
  "Oil & Gas",
  "Energy",
  "Industrial",
  "Railway",
  "Automotive",
  "Marine & Offshore",
  "General Trading",
  "Others"
] as const

const clientSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  clientCode: z.string().nullish().or(z.literal("")),
  trn: z.string().nullish().or(z.literal("")),
  email: z.string().nullish().or(z.literal("")).refine(
    (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    { message: "Invalid email format" }
  ),
  phone: z.string().nullish().or(z.literal("")),
  country: z.string().min(1, "Country is required"),
  category: z.string().nullish().or(z.literal("")),
  website: z.string().nullish().or(z.literal("")),
  address: z.string().nullish().or(z.literal("")),
})

type FormValues = z.infer<typeof clientSchema>

interface EditClientDialogProps {
  client: {
    id: string
    name: string
    clientCode?: string | null
    trn?: string | null
    email: string | null
    phone: string | null
    country?: string | null
    category?: string | null
    website?: string | null
    address?: string | null
  }
}

export function EditClientDialog({ client, customTrigger }: EditClientDialogProps & { customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [isPending, setIsPending] = React.useState(false)

  const form = useForm<FormValues>({
    resolver: zodResolver(clientSchema),
    defaultValues: {
      name: client.name,
      clientCode: client.clientCode || "",
      trn: client.trn || "",
      email: client.email || "",
      phone: client.phone || "",
      country: client.country || "",
      category: client.category || "Construction",
      website: client.website || "",
      address: client.address || "",
    },
  })

  async function onSubmit(values: FormValues) {
    setIsPending(true)
    try {
      const formData = new FormData()
      Object.entries(values).forEach(([key, value]) => {
        formData.append(key, value as string || "")
      })

      const result = await updateClient(client.id, formData)
      
      if (result.success) {
        toast.success("Client updated successfully")
        setOpen(false)
      } else {
        if (result.errors) {
          Object.entries(result.errors).forEach(([key, messages]) => {
            form.setError(key as any, { 
              type: "server", 
              message: Array.isArray(messages) ? messages[0] : "Validation error" 
            })
          })
          toast.error("Update failed. Please check the fields.")
        } else {
          toast.error((result as any).message || "Failed to update client")
        }
      }
    } catch (error) {
      toast.error("Internal server error")
      console.error(error)
    } finally {
      setIsPending(false)
    }
  }

  const onInvalid = (errors: any) => {
    console.error("Edit Form Errors:", errors)
    toast.error("Please correct the highlighted errors before updating.")
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button 
            variant="outline"
            className="rounded-2xl h-12 px-6 border-slate-100 bg-white shadow-sm hover:shadow-md hover:border-[#17686F]/30 hover:text-[#17686F] transition-all gap-2 font-bold uppercase text-[10px] tracking-widest"
          >
            <Edit3 className="h-4 w-4" /> Edit Profile
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
           {/* DECORATIVE ELEMENTS */}
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-2">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Building2 className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Edit Partner</h2>
                   <p className="text-white/60 text-sm font-medium">Lifecycle & Identity Management</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">
 
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Building2 className="h-3 w-3 text-[#17686F]" /> Entity Name <span className="text-rose-400">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Company Name" 
                          className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="clientCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Tag className="h-3 w-3 text-[#17686F]" /> System ID (Code)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. ALJ" 
                          className="rounded-xl h-12 bg-slate-50 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <p className="text-[9px] text-slate-400 mt-1 font-medium">Leave blank for auto-generation (e.g. ALJ).</p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="trn"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <ShieldCheck className="h-3 w-3 text-[#17686F]" /> Tax Reg # (TRN)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="Registration Number" 
                          className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Mail className="h-3 w-3 text-[#17686F]" /> Engagement Node (E-mail)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="email@example.com" 
                          className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Phone className="h-3 w-3 text-[#17686F]" /> Direct Uplink (Phone)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="+X XXX XXX" 
                          className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Globe className="h-3 w-3 text-[#17686F]" /> Base Country <span className="text-rose-400">*</span>
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm">
                            <SelectValue placeholder="Select Country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white">
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.code} value={country.name}>
                              <div className="flex items-center gap-3">
                                <img src={getFlagUrl(country.name)} alt={country.name} className="h-3 w-4 object-cover rounded-[1px] shadow-sm" />
                                {country.name}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Tag className="h-3 w-3 text-[#17686F]" /> Market Category
                      </FormLabel>
                      <Select
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                      >
                        <FormControl>
                          <SelectTrigger className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534]">
                            <SelectValue placeholder="Select Industry" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="bg-white">
                          {INDUSTRIES.map((industry) => (
                            <SelectItem key={industry} value={industry}>
                              {industry}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Globe2 className="h-3 w-3 text-[#17686F]" /> Digital HQ (Website)
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="www.company.com" 
                          className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-slate-400 flex items-center gap-2">
                        <Building2 className="h-3 w-3 text-[#17686F]" /> Registered Address
                      </FormLabel>
                      <FormControl>
                        <Input 
                          placeholder="e.g. Office 123, Building, City, Country" 
                          className="rounded-xl h-12 bg-white border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534] placeholder:text-slate-300" 
                          {...field} 
                          value={field.value ?? ""}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="pt-6 flex gap-4">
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
                  disabled={isPending}
                  className="flex-[2] rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-xs tracking-[0.3em] shadow-xl shadow-[#17686F]/20 hover:shadow-2xl hover:-translate-y-0.5 transition-all border-0 disabled:opacity-50"
                >
                   {isPending ? "Syncing Registry..." : "Update Partner Profile"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
