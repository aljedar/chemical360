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
import { Receipt, Calendar, CreditCard, FileText, Hash, Banknote, Landmark, Building2, Tag } from "lucide-react"
import { recordPaymentReceipt } from "@/app/actions/payments"
import { toast } from "sonner"
import { ReceiptVoucherDialog } from "@/components/documents/receipt-voucher-dialog"
import { SignatureSelector } from "@/components/signatures/signature-selector"

const COMMON_UAE_BANKS = [
  "Emirates NBD",
  "ADCB",
  "First Abu Dhabi Bank (FAB)",
  "Dubai Islamic Bank (DIB)",
  "Mashreq Bank",
  "RAK BANK",
  "Abu Dhabi Islamic Bank (ADIB)",
  "Commercial Bank of Dubai (CBD)",
  "Sharjah Islamic Bank"
]

const formSchema = z.object({
  invoiceId: z.string().min(1, "Invoice is required"),
  accountId: z.string().min(1, "Deposit account is required"),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  date: z.string().min(1, "Date is required"),
  paymentMode: z.string().min(1, "Payment mode is required"),
  bankName: z.string().optional(),
  reference: z.string().optional(),
  dueDate: z.string().optional(),
  purpose: z.string().optional(),
  notes: z.string().optional(),
  preparedBy: z.string().optional(),
  preparedBySignature: z.string().optional(),
  approvedBy: z.string().optional(),
  approvedBySignature: z.string().optional(),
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
  const [signatoryTab, setSignatoryTab] = React.useState<"prepared" | "approved">("approved")

  const unpaidInvoices = invoices.filter(i => i.amount > i.amountPaid)
  const bankAccounts = accounts.filter(a => a.subType === "CASH" || a.subType === "BANK" || a.subType === "CURRENT_ASSET")

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema) as any,
    mode: "onChange",
    defaultValues: {
      invoiceId: defaultInvoiceId || "",
      accountId: "",
      amount: 0,
      date: new Date().toISOString().split('T')[0],
      paymentMode: "BANK_TRANSFER",
      bankName: "",
      reference: "",
      dueDate: "",
      purpose: "100% upon delivery",
      notes: "",
      preparedBy: "",
      preparedBySignature: "",
      approvedBy: "Raphael Constantine",
      approvedBySignature: ""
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
        const balance = Math.max(0, inv.amount - inv.amountPaid)
        form.setValue("amount", balance, { shouldValidate: true, shouldDirty: true })
        form.clearErrors("amount")
      }
    }
  }, [selectedInvoiceId, unpaidInvoices, form])

  // Auto-route CHEQUE / PDC to PDC Received account if present in accounts
  React.useEffect(() => {
    if (selectedPaymentMode === "CHEQUE" || selectedPaymentMode === "PDC") {
      const pdcAcc = accounts.find(a => a.name.toLowerCase().includes("pdc") || a.accountNumber.startsWith("1203") || a.accountNumber.startsWith("1204"))
      if (pdcAcc) {
        form.setValue("accountId", pdcAcc.id, { shouldValidate: true })
        form.clearErrors("accountId")
      }
    }
  }, [selectedPaymentMode, accounts, form])

  const [createdReceiptId, setCreatedReceiptId] = React.useState<string | null>(null)
  const [voucherDialogOpen, setVoucherDialogOpen] = React.useState(false)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsSubmitting(true)
      const res = await recordPaymentReceipt({
        ...values,
        date: new Date(values.date),
        dueDate: values.paymentMode === "CHEQUE" && values.dueDate ? new Date(values.dueDate) : undefined
      })
      if (!res.success || !res.receipt) {
        toast.error(res.error || "Failed to record payment")
        return
      }
      toast.success(`Payment recorded successfully (${res.receipt.receiptNumber})`)
      setCreatedReceiptId(res.receipt.id)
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
      <DialogContent className="sm:max-w-[720px] max-h-[92vh] flex flex-col p-0 overflow-hidden bg-white border-0 rounded-2xl shadow-2xl">
        <div className="bg-[#1D3534] p-6 pb-6 text-white relative overflow-hidden flex-shrink-0">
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
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(92vh-190px)]">
              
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
                          <Input 
                            type="number" 
                            step="0.01" 
                            className="pl-9 h-12 bg-slate-50 border-slate-200 font-mono text-lg font-bold" 
                            value={field.value === 0 ? "" : field.value}
                            onChange={(e) => {
                              const val = e.target.value === "" ? 0 : parseFloat(e.target.value);
                              field.onChange(val);
                              if (val > 0) form.clearErrors("amount");
                            }}
                            onBlur={field.onBlur}
                            name={field.name}
                            ref={field.ref}
                          />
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
                      <Select 
                        onValueChange={(val) => {
                          field.onChange(val);
                          form.clearErrors("accountId");
                        }} 
                        value={field.value || ""}
                      >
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

                {/* PAYMENT MODE SELECTOR (VISUAL CARDS) */}
                <div className="col-span-2 space-y-2">
                  <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Payment Mode
                  </FormLabel>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: "CHEQUE", label: "Cheque / PDC", icon: CreditCard },
                      { id: "BANK_TRANSFER", label: "Bank Transfer", icon: Landmark },
                      { id: "CASH", label: "Cash", icon: Banknote },
                      { id: "CREDIT_CARD", label: "Credit Card", icon: CreditCard },
                    ].map((mode) => {
                      const isSelected = form.watch("paymentMode") === mode.id
                      return (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => form.setValue("paymentMode", mode.id)}
                          className={`flex items-center justify-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all ${
                            isSelected
                              ? "bg-[#17686F] text-white border-[#17686F] shadow-md shadow-[#17686F]/20 scale-[1.02]"
                              : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          <mode.icon className="h-4 w-4" />
                          <span>{mode.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* REFERENCE # */}
                <FormField
                  control={form.control}
                  name="reference"
                  render={({ field }) => (
                    <FormItem className={form.watch("paymentMode") === "CHEQUE" ? "col-span-1" : "col-span-2"}>
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                        {form.watch("paymentMode") === "CHEQUE"
                          ? "Cheque Number"
                          : form.watch("paymentMode") === "BANK_TRANSFER"
                          ? "Transfer / Transaction ID"
                          : "Reference #"}
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Hash className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <Input
                            placeholder={form.watch("paymentMode") === "CHEQUE" ? "e.g. 001332" : "Txn / Reference #"}
                            className="pl-9 h-12 bg-slate-50 border-slate-200 font-mono font-medium"
                            {...field}
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* CHEQUE DUE DATE (IF CHEQUE) */}
                {form.watch("paymentMode") === "CHEQUE" && (
                  <FormField
                    control={form.control}
                    name="dueDate"
                    render={({ field }) => (
                      <FormItem className="col-span-1">
                        <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                          Cheque Due Date
                        </FormLabel>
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

                {/* CLIENT / DRAWEE BANK NAME (FOR CHEQUE AND BANK TRANSFER) */}
                {(form.watch("paymentMode") === "CHEQUE" || form.watch("paymentMode") === "BANK_TRANSFER") && (
                  <FormField
                    control={form.control}
                    name="bankName"
                    render={({ field }) => (
                      <FormItem className="col-span-2">
                        <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500 flex items-center justify-between">
                          <span>Client's Bank Name (Drawee / Originating Bank)</span>
                          <span className="text-[10px] text-slate-400 font-normal lowercase">customer's issuing bank</span>
                        </FormLabel>
                        <FormControl>
                          <div className="space-y-2">
                            <div className="relative">
                              <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                              <Input
                                placeholder="Type client's bank (e.g. Emirates NBD, ADCB, DIB...)"
                                className="pl-9 h-12 bg-slate-50 border-slate-200 font-medium"
                                {...field}
                              />
                            </div>
                            <div className="flex flex-wrap gap-1.5 pt-0.5">
                              {COMMON_UAE_BANKS.map((b) => (
                                <button
                                  key={b}
                                  type="button"
                                  onClick={() => form.setValue("bankName", b)}
                                  className={`text-[10px] px-2 py-0.5 rounded-md border transition-all ${
                                    field.value === b
                                      ? "bg-emerald-100 border-emerald-300 text-emerald-800 font-bold"
                                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                  }`}
                                >
                                  {b}
                                </button>
                              ))}
                            </div>
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                )}

                {/* PURPOSE OF PAYMENT */}
                <FormField
                  control={form.control}
                  name="purpose"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500 flex items-center justify-between">
                        <span>Purpose of Payment</span>
                        <span className="text-[10px] text-slate-400 font-normal lowercase">printed in voucher purpose table</span>
                      </FormLabel>
                      <FormControl>
                        <div className="space-y-2">
                          <div className="relative">
                            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                            <Input
                              placeholder="e.g. 100% upon delivery, Advance payment, Final settlement"
                              className="pl-9 h-12 bg-slate-50 border-slate-200 font-medium text-slate-800"
                              {...field}
                            />
                          </div>
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {[
                              "100% upon delivery",
                              "50% Advance Payment",
                              "Part Payment Against Invoice",
                              "Final Settlement",
                              "Retention Release"
                            ].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => form.setValue("purpose", preset)}
                                className={`text-[10px] px-2.5 py-1 rounded-md border transition-all ${
                                  field.value === preset
                                    ? "bg-emerald-100 border-emerald-300 text-emerald-800 font-bold"
                                    : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                              >
                                {preset}
                              </button>
                            ))}
                          </div>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* INTERNAL REMARKS */}
                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel className="text-[11px] font-black uppercase tracking-widest text-slate-500">Internal Remarks</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <FileText className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                          <Input placeholder="Optional remarks (e.g. cheque handed to driver, cleared by bank)" className="pl-9 h-12 bg-slate-50 border-slate-200" {...field} />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* SIGNATURES ENTRY FEATURE */}
                <div className="col-span-2 pt-4 border-t border-slate-100">
                  <div className="flex items-center justify-between mb-3">
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-black uppercase tracking-widest text-slate-700 block">
                        Signatures & Authorizations
                      </span>
                      <span className="text-[10px] text-slate-400">
                        Choose who prepared and authorized this voucher
                      </span>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      Voucher Entry Feature
                    </span>
                  </div>

                  {/* ALWAYS KEEP HIDDEN SIGNATURE INPUTS MOUNTED */}
                  <input type="hidden" {...form.register("preparedBySignature")} />
                  <input type="hidden" {...form.register("approvedBySignature")} />

                  {/* TAB SWITCHER */}
                  <div className="bg-slate-100 p-1 rounded-xl grid grid-cols-2 gap-1 mb-3">
                    <button
                      type="button"
                      onClick={() => setSignatoryTab("prepared")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                        signatoryTab === "prepared"
                          ? "bg-white text-[#17686F] shadow-sm font-black"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>✍️ Prepared By</span>
                      <span className="text-[10px] font-normal opacity-75 truncate max-w-[140px]">
                        ({form.watch("preparedBy") || "Select Signee"})
                      </span>
                      {form.watch("preparedBySignature") && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setSignatoryTab("approved")}
                      className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                        signatoryTab === "approved"
                          ? "bg-white text-[#17686F] shadow-sm font-black"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>🛡️ Approved by</span>
                      <span className="text-[10px] font-normal opacity-75 truncate max-w-[140px]">
                        ({form.watch("approvedBy") || "Raphael Constantine"})
                      </span>
                      {form.watch("approvedBySignature") && (
                        <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block shrink-0" />
                      )}
                    </button>
                  </div>

                  {/* FULL-WIDTH SIGNATURE CARD CONTAINER */}
                  <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 shadow-inner">
                    <div className={signatoryTab === "prepared" ? "block" : "hidden"}>
                      <FormField
                        control={form.control}
                        name="preparedBy"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <SignatureSelector
                                value={field.value || ""}
                                onChange={field.onChange}
                                onSignatureChange={(val) => form.setValue("preparedBySignature", val || "")}
                                className="bg-white border-slate-200 h-11 text-xs font-bold text-[#17686F]"
                                label="Prepared By (Signee Name)"
                                placeholder="Select Signee..."
                                previewLabel="Prepared Signature Preview"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className={signatoryTab === "approved" ? "block" : "hidden"}>
                      <FormField
                        control={form.control}
                        name="approvedBy"
                        render={({ field }) => (
                          <FormItem>
                            <FormControl>
                              <SignatureSelector
                                value={field.value || ""}
                                onChange={field.onChange}
                                onSignatureChange={(val) => form.setValue("approvedBySignature", val || "")}
                                className="bg-white border-slate-200 h-11 text-xs font-bold text-[#17686F]"
                                label="Approved by (Official Authorization)"
                                previewLabel="Official Signature Preview"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                </div>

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

