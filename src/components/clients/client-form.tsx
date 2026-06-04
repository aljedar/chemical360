/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { createClient, updateClient } from "@/app/actions/client"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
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

const formSchema = z.object({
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

interface ClientFormProps {
  initialData?: any
  isEdit?: boolean
}

export function ClientForm({ initialData, isEdit = false }: ClientFormProps) {
  const router = useRouter()
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: initialData?.name || "",
      clientCode: initialData?.clientCode || "",
      trn: initialData?.trn || "",
      country: initialData?.country || "",
      category: initialData?.category || "Construction",
      email: initialData?.email || "",
      phone: initialData?.phone || "",
      website: initialData?.website || "",
      address: initialData?.address || "",
    },
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    const formData = new FormData()
    formData.append("name", values.name)
    if (values.clientCode) formData.append("clientCode", values.clientCode)
    if (values.trn) formData.append("trn", values.trn)
    formData.append("country", values.country)
    if (values.category) formData.append("category", values.category)
    if (values.email) formData.append("email", values.email)
    if (values.phone) formData.append("phone", values.phone)
    if (values.website) formData.append("website", values.website)
    if (values.address) formData.append("address", values.address)

    const result = isEdit 
      ? await updateClient(initialData.id, formData)
      : await createClient(formData)

    if (result.success) {
      toast.success(isEdit ? "Client updated successfully" : "Client created successfully")
      router.push("/dashboard/clients")
      router.refresh()
    } else {
      // Map server-side field errors if they exist
      if (result.errors) {
        Object.entries(result.errors).forEach(([key, messages]) => {
          form.setError(key as any, { 
            type: "server", 
            message: Array.isArray(messages) ? messages[0] : "Validation error" 
          })
        })
        toast.error("Registration failed. Please check the highlighted fields.")
      } else {
        toast.error((result as any).message || "An unexpected registry error occurred. Please try again.")
      }
    }
  }

  const onInvalid = (errors: any) => {
    console.error("Form Validation Errors:", errors)
    const fields = Object.keys(errors).map(f => f.toUpperCase()).join(", ")
    toast.error(`Validation Failed: ${fields}`)
  }

  const inputClass = "rounded-xl h-11 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-medium text-slate-900"
  const labelClass = "text-[10px] uppercase font-black tracking-[0.2em] text-slate-400 mb-1"

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-8">
        {/* ROW 1: Client Name + Client Code */}
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelClass}>Company Name <span className="text-rose-400">*</span></FormLabel>
                <FormControl>
                  <Input placeholder="e.g. Acme Corporation" className={inputClass} {...field} />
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
                <FormLabel className={labelClass}>Client ID</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. ALJ" className={inputClass} {...field} value={field.value ?? ""} />
                </FormControl>
                <p className="text-[10px] text-slate-400 mt-1 font-medium">Leave blank for auto-generation (e.g. ALJ).</p>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* ROW 2: TRN + Category */}
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="trn"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelClass}>TRN Number</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. 100234567800003" className={inputClass} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelClass}>Industry / Category</FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger className={inputClass}>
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
        </div>

        {/* ROW 3: Country + Website */}
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="country"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelClass}>Country <span className="text-rose-400">*</span></FormLabel>
                <Select
                  onValueChange={field.onChange}
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger className={inputClass}>
                      <SelectValue placeholder="Select a country" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-white">
                    {COUNTRIES.map((country) => (
                      <SelectItem key={country.code} value={country.name}>
                        <img src={getFlagUrl(country.name)} alt={country.code} className="h-3 w-4 inline-block mr-2 rounded-[1px] object-cover shadow-sm" />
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
            name="website"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelClass}>Website URL</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. www.company.com" className={inputClass} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* ROW 4: Phone + Email */}
        <div className="grid gap-6 md:grid-cols-2">
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel className={labelClass}>Phone Number</FormLabel>
                <FormControl>
                  <Input placeholder="e.g. +971 4 123 4567" className={inputClass} {...field} value={field.value ?? ""} />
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
                <FormLabel className={labelClass}>General E-mail</FormLabel>
                <FormControl>
                  <Input type="email" placeholder="info@company.com" className={inputClass} {...field} value={field.value ?? ""} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* ROW 5: Address */}
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel className={labelClass}>Registered Address</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Office 123, Building, City, Country" className={inputClass} {...field} value={field.value ?? ""} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* SUBMIT */}
        <div className="flex gap-4 pt-4 border-t border-slate-50">
          <Button 
            type="submit" 
            disabled={form.formState.isSubmitting}
            className="rounded-2xl h-12 px-10 font-black uppercase text-[10px] tracking-[0.2em] bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white shadow-xl shadow-[#17686F]/30 transition-all border-0 disabled:opacity-50"
          >
            {form.formState.isSubmitting 
              ? "Syncing Protocol..." 
              : isEdit ? "Update Client Profile" : "Finalize Onboarding"
            }
          </Button>
          <Button 
            type="button" 
            variant="outline" 
            className="rounded-2xl h-12 px-10 font-bold uppercase text-[10px] tracking-widest border-slate-100 bg-white text-slate-500 hover:bg-slate-50 transition-all"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  )
}
