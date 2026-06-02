/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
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
import { createContact } from "@/app/actions/contact"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Briefcase, Building2, User, Loader2, MapPin } from "lucide-react"

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  designation: z.string().optional().or(z.literal("")),
  clientType: z.enum(["EXISTING", "NEW_LEAD"]),
  clientId: z.string().optional().or(z.literal("")),
  newCompanyName: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
}).superRefine((data, ctx) => {
  if (data.clientType === "EXISTING" && !data.clientId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please select a company",
      path: ["clientId"]
    })
  }
  if (data.clientType === "NEW_LEAD" && !data.newCompanyName) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Please enter the company name",
      path: ["newCompanyName"]
    })
  }
})

interface ContactFormProps {
  clients: { id: string, name: string }[]
}

export function ContactForm({ clients }: ContactFormProps) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      designation: "",
      clientType: "EXISTING",
      clientId: "",
      newCompanyName: "",
      address: "",
    },
  })

  const clientType = useWatch({
    control: form.control,
    name: "clientType"
  })

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setIsPending(true)
    try {
      const formData = new FormData()
      formData.append("name", values.name)
      if (values.email) formData.append("email", values.email)
      if (values.phone) formData.append("phone", values.phone)
      if (values.designation) formData.append("designation", values.designation)
      if (values.address) formData.append("address", values.address)
      formData.append("clientType", values.clientType)
      
      if (values.clientType === "EXISTING" && values.clientId) {
          formData.append("clientId", values.clientId)
      } else if (values.clientType === "NEW_LEAD" && values.newCompanyName) {
          formData.append("newCompanyName", values.newCompanyName)
      }

      const result = await createContact(formData)

      if (result.success) {
        toast.success(values.clientType === "NEW_LEAD" ? "New Lead added successfully" : "Contact added successfully")
        router.push("/dashboard/contacts")
        router.refresh()
      } else {
        if (result.errors) {
            // Map field errors back to the form
            Object.keys(result.errors).forEach((key) => {
                form.setError(key as any, { 
                    type: "server", 
                    message: (result.errors as any)[key][0] 
                })
            })
            toast.error("Please correct the highlighted errors")
        } else {
            toast.error(result.message || "Something went wrong")
        }
      }
    } catch (err) {
      console.error(err)
      toast.error("An unexpected error occurred")
    } finally {
      setIsPending(false)
    }
  }

  const inputClass = "rounded-xl h-11 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-medium text-slate-900"
  const labelClass = "text-[10px] uppercase font-black tracking-[0.2em] text-slate-300 mb-1.5 ml-1"

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">
        <div className="grid gap-8 md:grid-cols-2">
           {/* CLIENT TYPE SELECTOR */}
           <FormField
            control={form.control}
            name="clientType"
            render={({ field }) => (
              <FormItem className="space-y-3">
                <FormLabel className={labelClass}>Select Type of client <span className="text-rose-400">*</span></FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className={inputClass}>
                      <SelectValue placeholder="Select type..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-white border-slate-100 rounded-xl">
                    <SelectItem value="EXISTING" className="p-3 hover:bg-[#17686F]/5 transition-colors">Existing Client (Registry)</SelectItem>
                    <SelectItem value="NEW_LEAD" className="p-3 hover:bg-[#17686F]/5 transition-colors">New Lead (On-the-fly)</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* DYNAMIC CLIENT SELECTION */}
          {clientType === "EXISTING" ? (
             <FormField
                control={form.control}
                name="clientId"
                render={({ field }) => (
                <FormItem className="space-y-3">
                    <FormLabel className={labelClass}>Company / Client <span className="text-rose-400">*</span></FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                        <SelectTrigger className={inputClass}>
                          <div className="flex items-center gap-2">
                            <Building2 className="h-4 w-4 text-[#17686F] opacity-40" />
                            <SelectValue placeholder="SELECT A COMPANY" />
                          </div>
                        </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-white border-slate-100 rounded-xl overflow-y-auto max-h-[300px]">
                        {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id} className="p-3 border-b border-slate-50 last:border-0 hover:bg-[#17686F]/5 transition-colors">
                            {client.name}
                        </SelectItem>
                        ))}
                    </SelectContent>
                    </Select>
                    <FormMessage />
                </FormItem>
                )}
            />
          ) : (
            <FormField
                control={form.control}
                name="newCompanyName"
                render={({ field }) => (
                <FormItem className="space-y-3">
                    <FormLabel className={labelClass}>New Company Name <span className="text-rose-400">*</span></FormLabel>
                    <FormControl>
                    <div className="relative">
                        <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#17686F]" />
                        <Input placeholder="e.g. Acme Corporation" className={`${inputClass} pl-11`} {...field} />
                    </div>
                    </FormControl>
                    <FormMessage />
                </FormItem>
                )}
            />
          )}
        </div>

        <div className="bg-[#F8F9FA]/30 rounded-[2rem] p-8 border border-slate-100/50 space-y-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.3em] text-[#17686F] ml-1">Contact Metadata</p>
            
            <div className="grid gap-8 md:grid-cols-2">
                <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel className={labelClass}>Full Name <span className="text-rose-400">*</span></FormLabel>
                        <FormControl>
                        <div className="relative">
                            <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                            <Input placeholder="e.g. John Smith" className={`${inputClass} pl-11`} {...field} />
                        </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="designation"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel className={labelClass}>Designation</FormLabel>
                        <FormControl>
                        <div className="relative">
                            <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                            <Input placeholder="e.g. Procurement Manager" className={`${inputClass} pl-11`} {...field} />
                        </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>

            <div className="grid gap-8 md:grid-cols-2">
                <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel className={labelClass}>Phone Number</FormLabel>
                        <FormControl>
                        <Input placeholder="e.g. +971 50 123 4567" className={inputClass} {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                    <FormItem className="space-y-3">
                        <FormLabel className={labelClass}>E-mail Address</FormLabel>
                        <FormControl>
                        <Input type="email" placeholder="john@company.com" className={inputClass} {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </div>

            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem className="space-y-3">
                  <FormLabel className={labelClass}>Registered Address</FormLabel>
                  <FormControl>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                      <Input placeholder="e.g. Office 123, Building, City, Country" className={`${inputClass} pl-11`} {...field} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
        </div>

        <div className="flex gap-4 pt-4 border-t border-slate-100">
          <Button 
            type="submit" 
            disabled={isPending}
            className="rounded-2xl h-14 px-12 font-black uppercase text-[11px] tracking-[0.2em] bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white shadow-xl shadow-[#17686F]/30 transition-all border-0 disabled:opacity-50"
          >
            {isPending ? (
                <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Processing...
                </>
            ) : (
                "Authorize Contact"
            )}
          </Button>
          <Button 
            type="button" 
            variant="outline" 
            className="rounded-2xl h-14 px-12 font-bold uppercase text-[11px] tracking-widest border-slate-100 bg-white text-slate-400 hover:bg-slate-50 transition-all"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  )
}
