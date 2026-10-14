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
import { Receipt, Calendar, CreditCard, FileText, Hash, Banknote } from "lucide-react"
import { recordPaymentReceipt } from "@/app/actions/payments"
import { toast } from "sonner"
import { ReceiptVoucherDialog } from "@/components/documents/receipt-voucher-dialog"

const formSchema = z.object({
  invoiceId: z.string().min(1, "Invoice is required"),
  accountId: z.string().min(1, "Deposit account is required"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  date: z.string().min(1, "Date is required"),
  paymentMode: z.string().min(1, "Payment mode is required"),
  reference: z.string().optional(),
  dueDate: z.string().optional(),
  notes: z.string().optional()
})

interface RecordPaymentDialogProps {
  invoices: { id: string; invoiceNumber: string; amount: number; amountPaid: number; clientName: string | null }[];
  accounts: { id: string; name: string; accountNumber: string; subType: string | null }[];
  defaultInvoiceId?: string;
  trigger?: React.ReactNode;
}

export function RecordPaymentDialog({ invoices, accounts, defaultInvoiceId, trigger }: RecordPaymentDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const unpaidInvoices = invoices.filter(i => i.amount > i.amountPaid)
  const bankAccounts = accounts.filter(a => a.subType === "CASH" || a.subType === "BANK" || a.subType === "CURRENT_ASSET")

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    defaultValues: {
      invoiceId: defaultInvoiceId || "",
      accountId: "",
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      paymentMode: "BANK_TRANSFER",
      reference: "",
      dueDate: "",
      notes: ""
    },
  })

  // Track previously auto-filled invoice ID to avoid resetting user's typed amount
  const prevInvoiceIdRef = React.useRef<string>("")
  const selectedInvoiceId = form.watch("invoiceId")
  const selectedPaymentMode = form.watch("paymentMode")

  React.useEffect(() => {
    if (selectedInvoiceId && selectedInvoiceId !== prevInvoiceIdRef.current) {
      prevInvoiceIdRef.current = selectedInvoiceId
      const inv = unpaidInvoices.find(i => i.id === selectedInvoiceId)
      if (inv) {
        form.setValue("amount", inv.amount - inv.amountPaid)
      }
    }
  }, [selectedInvoiceId, unpaidInvoices, form])

  // Auto-route CHEQUE / PDC to PDC Received account if present in accounts
  React.useEffect(() => {
    if (selectedPaymentMode === "CHEQUE" || selectedPaymentMode === "PDC") {
      const pdcAcc = accounts.find(a => a.name.toLowerCase().includes("pdc") || a.accountNumber.startsWith("1204"))
      if (pdcAcc) {
        form.setValue("accountId", pdcAcc.id)
      }
    }
  }, [selectedPaymentMode, accounts, form])

  const [createdReceiptId, setCreatedReceiptId] = React.useState<string | null>(null)
  const [voucherDialogOpen, setVoucherDialogOpen] = React.useState(false)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsSubmitting(true)
      const receipt = await recordPaymentReceipt({
        ...values,
        date: new Date(values.date),
        dueDate: values.paymentMode === "CHEQUE" && values.dueDate ? new Date(values.dueDate) : undefined
      })
      toast.success(`Payment recorded successfully (${receipt.receiptNumber})`)
      setCreatedReceiptId(receipt.id)
      setOpen(false)
      form.reset()
      setVoucherDialogOpen(true)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to record payment")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button className="bg-[#17686F] hover:bg-[#125358] text-white rounded-xl shadow-lg shadow-[#17686F]/20 font-black uppercase tracking-widest text-[11px] h-12 px-6">
            <Receipt className="h-4 w-4 mr-2" />
            Record Payment
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] p-0 overflow-hidden bg-white border-0 rounded-2xl shadow-2xl">
        <div className="bg-[#1D3534] p-6 pb-8 text-white relative overflow-hidden">
          <div className="absolute inset-0 bg-[url('/noise.png')] opacity-[0.03] mix-blend-overlay"></div>
          <DialogHeader className="relative z-10">
            <DialogTitle className="text-2xl font-black tracking-tight text-white flex items-center gap-2">
              <Receipt className="h-6 w-6 text-emerald-400" />
              Record Payment
            </DialogTitle>
            <DialogDescription className="text-emerald-100/70 font-medium">
              Record a payment received from a customer for an outstanding invoice.
            </DialogDescription>
          </DialogHeader>
        </div>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <div className="p-6 space-y-6">
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="invoiceId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Invoice</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select an unpaid invoice" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {unpaidInvoices.map((inv) => (
                            <SelectItem key={inv.id} value={inv.id} className="font-medium">
                              {inv.invoiceNumber} - {inv.clientName || 'Unknown Client'} (Balance: AED {(inv.amount - inv.amountPaid).toFixed(2)})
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
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Amount Received (AED)</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Banknote className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input type="number" step="0.01" className="pl-9 h-12 bg-slate-50 border-slate-200 font-mono text-lg font-bold" {...field} />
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
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Payment Date</FormLabel>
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
                  name="accountId"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Deposit To Account</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select bank or cash account" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {bankAccounts.map((acc) => (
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

                <FormField
                  control={form.control}
                  name="paymentMode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Payment Mode</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="h-12 bg-slate-50 border-slate-200">
                            <SelectValue placeholder="Select mode" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                          <SelectItem value="CASH">Cash</SelectItem>
                          <SelectItem value="CHEQUE">Cheque</SelectItem>
                          <SelectItem value="CREDIT_CARD">Credit Card</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reference"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Reference #</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input placeholder="Txn ID or Cheque #" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {form.watch("paymentMode") === "CHEQUE" && (
                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Cheque Due Date</FormLabel>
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
                )}

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Internal Notes</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FileText className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                          <Input placeholder="Optional notes" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

              </div>

            </div>

            <div className="bg-slate-50 p-6 border-t border-slate-100 flex justify-end gap-3">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                className="h-12 px-6 rounded-xl font-black uppercase tracking-widest text-[11px]"
              >
                Cancel
              </Button>
              <Button 
                type="submit" 
                disabled={isSubmitting}
                className="bg-[#17686F] hover:bg-[#125358] text-white rounded-xl font-black uppercase tracking-widest text-[11px] h-12 px-8"
              >
                {isSubmitting ? "Recording..." : "Record Payment"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
    {createdReceiptId && (
      <ReceiptVoucherDialog
        receiptId={createdReceiptId}
        open={voucherDialogOpen}
        onOpenChange={setVoucherDialogOpen}
      />
    )}
  </>
  )
}

