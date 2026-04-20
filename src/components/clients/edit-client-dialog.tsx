/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Edit3 } from "lucide-react"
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
import { COUNTRIES } from "@/lib/countries"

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
      <DialogContent className="max-w-2xl p-0 bg-transparent border-0 shadow-none overflow-visible">
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-2xl p-10 space-y-8 relative overflow-hidden">
          {/* DECORATIVE ACCENT */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#17686F] to-emerald-400" />
          
          <DialogHeader className="space-y-1 text-left">
            <DialogTitle className="text-3xl font-black uppercase tracking-tighter text-[#1D3534]">Edit Partner</DialogTitle>
            <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.3em]">Lifecycle & Identity Management</p>
          </DialogHeader>
 
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#1D3534]">Entity Name <span className="text-rose-400">*</span></FormLabel>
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#636E72]">System ID (Code)</FormLabel>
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#636E72]">Tax Reg # (TRN)</FormLabel>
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#636E72]">Engagement Node (E-mail)</FormLabel>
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#636E72]">Direct Uplink (Phone)</FormLabel>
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#1D3534]">Base Country <span className="text-rose-400">*</span></FormLabel>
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
                              {country.name}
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#636E72]">Market Category</FormLabel>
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
                      <FormLabel className="text-[10px] uppercase font-black tracking-widest text-[#636E72]">Digital HQ (Website)</FormLabel>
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
