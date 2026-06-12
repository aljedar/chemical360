"use client"

import * as React from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Plus, Calendar, FileText, Hash, Banknote, ArrowRightLeft } from "lucide-react"
import { createJournalEntry } from "@/app/actions/accounting"
import { toast } from "sonner"

const formSchema = z.object({
  date: z.string().min(1, "Date is required"),
  description: z.string().min(1, "Description is required"),
  reference: z.string().optional(),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  type: z.enum(["DEBIT", "CREDIT"]),
  offsetAccountId: z.string().min(1, "Offset account is required"),
  bankName: z.string().optional()
})

type FormValues = z.infer<typeof formSchema>

interface Props {
  currentAccount: { id: string; name: string; accountNumber: string; type: string };
  allAccounts: { id: string; name: string; accountNumber: string }[];
}

export function RecordTransactionDialog({ currentAccount, allAccounts }: Props) {
  const [open, setOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  // Suggest default action based on account type
  const defaultType = (currentAccount.type === "ASSET" || currentAccount.type === "EXPENSE") ? "DEBIT" : "CREDIT"

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      date: new Date().toISOString().split('T')[0],
      description: "",
      reference: "",
      amount: 0,
      type: defaultType,
      offsetAccountId: "",
      bankName: ""
    },
  })

  const selectedOffsetId = form.watch("offsetAccountId")
  const selectedOffsetAccount = allAccounts.find(a => a.id === selectedOffsetId)
  const isBankAccount = selectedOffsetAccount?.name.toUpperCase().includes("BANK")

  async function onSubmit(values: FormValues) {
    try {
      setIsSubmitting(true)
      
      const lines = []
      
      if (values.type === "DEBIT") {
        lines.push({ accountId: currentAccount.id, debit: values.amount, credit: 0 })
        lines.push({ accountId: values.offsetAccountId, debit: 0, credit: values.amount })
      } else {
        lines.push({ accountId: currentAccount.id, debit: 0, credit: values.amount })
        lines.push({ accountId: values.offsetAccountId, debit: values.amount, credit: 0 })
      }

      const finalDescription = values.bankName 
        ? `${values.description} (Bank: ${values.bankName})` 
        : values.description

      const res = await createJournalEntry({
        date: new Date(values.date),
        description: finalDescription,
        reference: values.reference || undefined,
        lines
      })

      if (!res.success) {
        toast.error(res.error)
        return
      }

      toast.success("Transaction recorded successfully")
      setOpen(false)
      form.reset()
    } catch (error) {
      toast.error("Failed to record transaction")
      console.error(error)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#17686F] hover:bg-[#125358] text-white rounded-xl shadow-lg shadow-[#17686F]/20 font-black uppercase tracking-widest text-[11px] h-12 px-6 transition-all">
          <Plus className="h-4 w-4 mr-2" />
          Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden bg-white border-0 rounded-2xl shadow-2xl">
        <div className="bg-[#1D3534] p-6 pb-8 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay"></div>
          <DialogHeader className="relative z-10">
            <DialogTitle className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <ArrowRightLeft className="h-6 w-6 text-emerald-400" />
              Record Transaction
            </DialogTitle>
            <DialogDescription className="text-emerald-100/70 font-medium">
              Post an entry directly to {currentAccount.accountNumber} - {currentAccount.name}.
            </DialogDescription>
          </DialogHeader>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Transaction Action</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select action" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="DEBIT">Debit (Increase {currentAccount.name})</SelectItem>
                          <SelectItem value="CREDIT">Credit (Decrease {currentAccount.name})</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="offsetAccountId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Offset Account (The other side)</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select balancing account (e.g., Bank)" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {allAccounts.map((acc) => (
                            <SelectItem key={acc.id} value={acc.id} className="font-medium">
                              {acc.accountNumber} - {acc.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {isBankAccount && (
                  <FormField
                    control={form.control}
                    name="bankName"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Bank Name</FormLabel>
                        <FormControl>
                          <div className="relative">
                            <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input placeholder="e.g. Emirates NBD, ADCB" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                <FormField
                  control={form.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem className="col-span-2 sm:col-span-1">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Amount (AED)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input type="number" step="0.01" className="pl-9 h-12 bg-slate-50 border-slate-200 font-mono font-bold" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem className="col-span-2 sm:col-span-1">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Date</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input type="date" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="col-span-2 sm:col-span-1">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Description</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FileText className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input placeholder="e.g. Salary Payment" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reference"
                  render={({ field }) => (
                    <FormItem className="col-span-2 sm:col-span-1">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Reference (Optional)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input placeholder="e.g. TRN-12345" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              </div>
            </div>

            <div className="p-6 pt-0 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="h-12 font-bold uppercase text-[11px] tracking-widest">
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting} className="h-12 bg-[#17686F] hover:bg-[#125358] text-white font-bold uppercase text-[11px] tracking-widest px-8 rounded-xl shadow-lg">
                {isSubmitting ? "Posting..." : "Post Entry"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
