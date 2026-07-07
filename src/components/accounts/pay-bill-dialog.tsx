"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { recordVendorPayment } from "@/app/actions/vendor"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import { Building2, CreditCard, AlertCircle, CheckCircle2 } from "lucide-react"

type Account = { id: string; name: string; accountNumber: string; subType: string }

interface PayBillDialogProps {
  bill: {
    id: string
    billNumber: string
    vendorName: string
    amount: number
    amountPaid: number
    vatAmount: number
  }
  accounts: Account[]
  trigger?: React.ReactNode
}

export function PayBillDialog({ bill, accounts, trigger }: PayBillDialogProps) {
  const router      = useRouter()
  const outstanding = bill.amount - bill.amountPaid
  const [open, setOpen]         = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [success, setSuccess]   = useState<string | null>(null)

  const [form, setForm] = useState({
    amount:      outstanding.toFixed(2),
    date:        new Date().toISOString().split("T")[0],
    accountId:   accounts[0]?.id ?? "",
    paymentMode: "BANK_TRANSFER",
    reference:   "",
    dueDate:     "",
    notes:       "",
  })

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      const amount = parseFloat(form.amount)
      if (isNaN(amount) || amount <= 0) throw new Error("Invalid amount")
      if (amount > outstanding + 0.01) throw new Error(`Amount exceeds outstanding balance of AED ${outstanding.toFixed(2)}`)

      await recordVendorPayment({
        billId:      bill.id,
        amount,
        date:        new Date(form.date),
        accountId:   form.accountId,
        paymentMode: form.paymentMode,
        reference:   form.reference || undefined,
        dueDate:     form.dueDate ? new Date(form.dueDate) : undefined,
        notes:       form.notes || undefined,
      })
      setSuccess(`Payment of AED ${amount.toFixed(2)} recorded successfully.`)
      router.refresh()
      setTimeout(() => { setOpen(false); setSuccess(null) }, 1800)
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred")
    } finally {
      setLoading(false)
    }
  }

  const needsDueDate = form.paymentMode === "PDC" || form.paymentMode === "CHEQUE"

  return (
    <Dialog open={open} onOpenChange={v => { setOpen(v); setError(null); setSuccess(null) }}>
      <DialogTrigger asChild>
        {trigger ?? (
          <button className="bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase tracking-widest text-[10px] h-9 px-5 rounded-xl flex items-center gap-2 transition-colors shadow-sm">
            <CreditCard className="h-3.5 w-3.5" />
            Pay Bill
          </button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-lg rounded-3xl border-0 shadow-2xl p-0 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-br from-[#17686F] to-[#0f4a4f] px-7 pt-7 pb-6">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-1">
              <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center">
                <Building2 className="h-5 w-5 text-white" />
              </div>
              <DialogTitle className="text-white font-black text-lg leading-none">Pay Vendor Bill</DialogTitle>
            </div>
            <p className="text-white/60 text-[11px] font-medium uppercase tracking-widest ml-12">
              {bill.billNumber} · {bill.vendorName}
            </p>
          </DialogHeader>

          {/* Outstanding badge */}
          <div className="mt-5 grid grid-cols-3 gap-3 ml-0">
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <p className="text-white/50 text-[9px] font-black uppercase tracking-widest">Bill Total</p>
              <p className="text-white font-black text-base font-mono">AED {bill.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="bg-white/10 rounded-2xl px-4 py-3">
              <p className="text-white/50 text-[9px] font-black uppercase tracking-widest">Paid So Far</p>
              <p className="text-white font-black text-base font-mono">AED {bill.amountPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
            <div className="bg-amber-400/20 border border-amber-400/30 rounded-2xl px-4 py-3">
              <p className="text-amber-300 text-[9px] font-black uppercase tracking-widest">Outstanding</p>
              <p className="text-amber-200 font-black text-base font-mono">AED {outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="px-7 py-6 space-y-4 bg-white">

          {/* Amount */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Payment Amount (AED)</Label>
            <Input
              type="number" step="0.01" min="0.01" max={outstanding + 0.01}
              value={form.amount} onChange={e => set("amount", e.target.value)}
              className="h-11 rounded-xl border-slate-200 font-mono font-bold text-slate-900 text-base"
              required
            />
          </div>

          {/* Date + Mode row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Payment Date</Label>
              <Input
                type="date" value={form.date} onChange={e => set("date", e.target.value)}
                className="h-11 rounded-xl border-slate-200"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Payment Mode</Label>
              <Select value={form.paymentMode} onValueChange={v => set("paymentMode", v)}>
                <SelectTrigger className="h-11 rounded-xl border-slate-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                  <SelectItem value="PDC">PDC (Post-Dated Cheque)</SelectItem>
                  <SelectItem value="CASH">Cash</SelectItem>
                  <SelectItem value="ONLINE">Online Payment</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Bank Account */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Pay From Account</Label>
            <Select value={form.accountId} onValueChange={v => set("accountId", v)}>
              <SelectTrigger className="h-11 rounded-xl border-slate-200">
                <SelectValue placeholder="Select bank / cash account" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map(a => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.accountNumber} — {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Reference */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Cheque / Reference No.</Label>
            <Input
              type="text" placeholder="e.g. CHQ-001 or TT-REF-2026"
              value={form.reference} onChange={e => set("reference", e.target.value)}
              className="h-11 rounded-xl border-slate-200"
            />
          </div>

          {/* PDC due date */}
          {needsDueDate && (
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase tracking-widest text-amber-600">
                Cheque Date {form.paymentMode === "PDC" && "(PDC — date on cheque)"}
              </Label>
              <Input
                type="date" value={form.dueDate} onChange={e => set("dueDate", e.target.value)}
                className="h-11 rounded-xl border-amber-200 focus:ring-amber-300"
              />
            </div>
          )}

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Notes (optional)</Label>
            <Input
              type="text" placeholder="Payment note..."
              value={form.notes} onChange={e => set("notes", e.target.value)}
              className="h-11 rounded-xl border-slate-200"
            />
          </div>

          {/* Journal preview */}
          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-1.5 text-[11px]">
            <p className="font-black text-[9px] uppercase tracking-widest text-slate-400 mb-2">Journal Preview</p>
            <div className="flex justify-between">
              <span className="text-slate-600">DR — Accounts Payable</span>
              <span className="font-mono font-bold text-sky-600">AED {parseFloat(form.amount || "0").toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">CR — {accounts.find(a => a.id === form.accountId)?.name ?? "Bank / Cash"}</span>
              <span className="font-mono font-bold text-emerald-600">AED {parseFloat(form.amount || "0").toFixed(2)}</span>
            </div>
          </div>

          {/* Error / Success */}
          {error && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3 text-red-600 text-[11px] font-medium">
              <AlertCircle className="h-4 w-4 shrink-0" /> {error}
            </div>
          )}
          {success && (
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-3 text-emerald-700 text-[11px] font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {success}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit" disabled={loading}
            className="w-full h-12 bg-[#17686F] hover:bg-[#125358] disabled:opacity-50 text-white font-black uppercase tracking-widest text-[11px] rounded-2xl flex items-center justify-center gap-2 transition-colors shadow-lg shadow-[#17686F]/20 mt-1"
          >
            {loading ? "Processing…" : (
              <><CreditCard className="h-4 w-4" /> Record Vendor Payment</>
            )}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
