"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Pencil, Building2, Globe, Tag, Phone, Mail, Globe2, FileText, ChevronRight, Check, MapPin } from "lucide-react"
import { toast } from "sonner"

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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { COUNTRIES, getFlagUrl } from "@/lib/countries"
import { updateSupplier } from "@/app/actions/supplier"
import { SUPPLIER_CATEGORIES } from "@/lib/constants/supplier-categories"
import { cn, getSupplierClassColor } from "@/lib/utils"

const supplierSchema = z.object({
  name: z.string().min(2, "Company name is required"),
  country: z.string().min(1, "Please select a country"),
  category: z.string().min(1, "Please select a category"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().optional(),
  website: z.string().optional(),
  trn: z.string().optional(),
  scopeOfWork: z.string().optional(),
  tags: z.string().optional(),
  address: z.string().optional(),
})

interface EditSupplierDialogProps {
  supplier: any
}

export function EditSupplierDialog({ supplier }: EditSupplierDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const router = useRouter()

  const form = useForm<z.infer<typeof supplierSchema>>({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: supplier?.name || "",
      country: supplier?.country || "United Arab Emirates",
      category: supplier?.category || "",
      email: supplier?.email || "",
      phone: supplier?.phone || "",
      website: supplier?.website || "",
      trn: supplier?.trn || "",
      address: supplier?.address || "",
      scopeOfWork: supplier?.scopeOfWork || "",
      tags: supplier?.tags || "",
    },
  })

  // Sync state if supplier changes
  React.useEffect(() => {
    if (open && supplier) {
      form.reset({
        name: supplier.name || "",
        country: supplier.country || "United Arab Emirates",
        category: supplier.category || "",
        email: supplier.email || "",
        phone: supplier.phone || "",
        website: supplier.website || "",
        trn: supplier.trn || "",
        address: supplier.address || "",
        scopeOfWork: supplier.scopeOfWork || "",
        tags: supplier.tags || "",
      })
    }
  }, [open, supplier, form])

  async function onSubmit(values: z.infer<typeof supplierSchema>) {
    setIsSubmitting(true)
    try {
      const result = await updateSupplier(supplier.id, values)
      if (result.success) {
        toast.success("Vendor details updated successfully!")
        setOpen(false)
        router.refresh()
      } else {
        toast.error(result.message || "Something went wrong")
      }
    } catch (error) {
      toast.error("An unexpected error occurred")
    } finally {
      setIsSubmitting(false)
    }
  }

  const categoryInfo = SUPPLIER_CATEGORIES.find(c => c.label === form.watch("category"))
  const supplierClass = categoryInfo?.class || supplier.class

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all rounded-lg">
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent 
        className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
           <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
           
           <div className="relative z-10">
             <div className="flex items-center gap-3 mb-4">
                <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                   <Building2 className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                   <h2 className="text-2xl font-black tracking-tight">Modify Vendor</h2>
                   <p className="text-white/60 text-sm font-medium">Update profile and registration details</p>
                </div>
             </div>
           </div>
        </div>

        <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
              {/* BASIC INFO SECTION */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <Building2 className="h-3 w-3 text-[#17686F]" /> Supplier Name
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Al Jeddar Trading LLC" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                      </FormControl>
                      <FormMessage className="text-[10px] font-bold" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="country"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <Globe className="h-3 w-3 text-[#17686F]" /> Country
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium">
                            <SelectValue placeholder="Select Country" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl border-slate-100 shadow-2xl bg-white max-h-[250px] overflow-y-auto">
                          {COUNTRIES.map((country) => (
                            <SelectItem key={country.name} value={country.name} className="rounded-xl focus:bg-[#17686F]/5">
                              <div className="flex items-center gap-3">
                                <img src={getFlagUrl(country.name)} alt={country.name} className="h-3 w-4 object-cover rounded-[1px]" />
                                <span className="font-medium text-slate-700">{country.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* CATEGORY & CONTACT SECTION */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <Tag className="h-3 w-3 text-[#17686F]" /> Category
                      </FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value} value={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium">
                            <SelectValue placeholder="Select Category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="rounded-2xl border-slate-100 shadow-2xl bg-white">
                          {SUPPLIER_CATEGORIES.map((cat) => (
                            <SelectItem key={cat.label} value={cat.label} className="rounded-xl focus:bg-[#17686F]/5">
                              <div className="flex items-center justify-between w-full">
                                <span className="font-medium text-slate-700">{cat.label}</span>
                                <span className={cn("text-[10px] font-black px-1.5 py-0.5 rounded ml-2 border", getSupplierClassColor(cat.class))}>CLASS {cat.class}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormItem className="space-y-3">
                  <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400">Class Rating</FormLabel>
                  <div className="h-12 flex items-center px-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <Badge variant="outline" className={cn("text-[10px] font-black px-2 py-0.5", getSupplierClassColor(supplierClass))}>
                      CLASS {supplierClass}
                    </Badge>
                  </div>
                </FormItem>
              </div>

              {/* CONTACT DETAILS */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <Mail className="h-3 w-3 text-[#17686F]" /> Email
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="finance@company.com" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="phone"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <Phone className="h-3 w-3 text-[#17686F]" /> Phone
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="+971 4 123 4567" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="website"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <Globe2 className="h-3 w-3 text-[#17686F]" /> Website
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="www.company.com" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* TRN AND ADDRESS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <FormField
                  control={form.control}
                  name="trn"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <FileText className="h-3 w-3 text-[#17686F]" /> TRN Number
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="100xxxxxxxxxxxx" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem className="space-y-3">
                      <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                        <MapPin className="h-3 w-3 text-[#17686F]" /> Address
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="Office 101, Business Bay, Dubai" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* SCOPE OF WORK */}
              <FormField
                control={form.control}
                name="scopeOfWork"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                      <FileText className="h-3 w-3 text-[#17686F]" /> Scope of Work / Description
                    </FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe the materials or services provided..." className="min-h-[100px] rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium resize-none" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* TAGS */}
              <FormField
                control={form.control}
                name="tags"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                      <Tag className="h-3 w-3 text-[#17686F]" /> Search Tags
                    </FormLabel>
                    <FormControl>
                      <Input placeholder="steel, pipe, fabrication (comma separated)" className="h-12 rounded-2xl border-slate-100 bg-slate-50/50 focus:bg-white focus:ring-2 focus:ring-[#17686F]/20 transition-all font-medium" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* ACTIONS */}
              <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-100">
                <Button 
                  type="button"
                  variant="ghost" 
                  onClick={() => setOpen(false)}
                  className="h-12 rounded-2xl px-6 font-bold text-slate-400 hover:text-slate-600 transition-all"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit"
                  disabled={isSubmitting}
                  className="h-12 rounded-2xl bg-[#17686F] hover:bg-[#07292A] text-white font-black px-8 shadow-lg shadow-[#17686F]/20 transition-all flex items-center gap-2"
                >
                  {isSubmitting ? "Saving..." : "Save Changes"}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
