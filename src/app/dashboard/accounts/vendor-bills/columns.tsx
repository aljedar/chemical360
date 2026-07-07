"use client"

import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ExternalLink, ChevronDown, ChevronUp, CheckCircle, Clock } from "lucide-react"
import { useState } from "react"
import { PayBillDialog } from "@/components/accounts/pay-bill-dialog"

type BillLine    = { id: string; debit: number; credit: number; description?: string | null; account: { name: string; accountNumber: string } | null }
type BillPayment = { id: string; paymentNumber: string; date: Date; amount: number; paymentMode: string; reference?: string | null; dueDate?: Date | null; account: { name: string; accountNumber: string } | null }
type Account     = { id: string; name: string; accountNumber: string; subType: string }

export type VendorBillRow = {
  id: string
  billNumber: string
  vendorName: string
  date: Date
  dueDate: Date | null
  amount: number
  amountPaid: number
  vatAmount: number
  status: string
  notes: string | null
  account?:      { name: string } | null
  supplier?:     { id: string; name: string } | null
  items?:        { id: string; description: string; quantity: number; unitPrice: number; total: number }[]
  payments?:     BillPayment[]
  journalEntry?: { id: string; lines: BillLine[] } | null
  // injected by page
  _accounts?:    Account[]
}

/* ── Collapsible splitup: items + journal + payments ── */
function BillSplitup({ row }: { row: VendorBillRow }) {
  const [open, setOpen] = useState(false)
  const items    = row.items    ?? []
  const jLines   = row.journalEntry?.lines ?? []
  const payments = row.payments ?? []
  const outstanding = row.amount - row.amountPaid
  const hasContent  = items.length > 0 || jLines.length > 0

  return (
    <div className="py-1 min-w-[300px] space-y-1.5">
      {/* Toggle */}
      {hasContent && (
        <button
          onClick={() => setOpen(o => !o)}
          className="flex items-center gap-1.5 text-[11px] font-black text-slate-500 hover:text-[#17686F] transition-colors group"
        >
          {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          <span>{items.length} Item{items.length !== 1 ? "s" : ""}</span>
          <span className="text-slate-300">·</span>
          <span className="text-sky-600">{jLines.length} Ledger Lines</span>
          {payments.length > 0 && (
            <><span className="text-slate-300">·</span>
            <span className="text-emerald-600">{payments.length} Payment{payments.length !== 1 ? "s" : ""}</span></>
          )}
        </button>
      )}

      {open && (
        <>
          {/* Bill Items */}
          {items.length > 0 && (
            <div className="rounded-xl border border-slate-100 overflow-hidden text-[10px]">
              <div className="grid grid-cols-[1fr_50px_65px_65px] bg-slate-50 px-2.5 py-1 border-b border-slate-200">
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400">Description</span>
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">Qty</span>
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">Unit Price</span>
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">Total</span>
              </div>
              {items.map(item => (
                <div key={item.id} className="grid grid-cols-[1fr_50px_65px_65px] items-center px-2.5 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/40">
                  <span className="font-medium text-slate-700 truncate">{item.description}</span>
                  <span className="text-right text-slate-500">{item.quantity}</span>
                  <span className="text-right font-mono text-slate-500">{item.unitPrice.toFixed(2)}</span>
                  <span className="text-right font-mono font-bold text-slate-800">{item.total.toFixed(2)}</span>
                </div>
              ))}
              {row.vatAmount > 0 && (
                <div className="grid grid-cols-[1fr_50px_65px_65px] px-2.5 py-1.5 bg-amber-50/60 border-t border-slate-100">
                  <span className="font-black text-[9px] text-amber-700 uppercase tracking-widest">VAT (5%)</span>
                  <span className="col-span-2" />
                  <span className="text-right font-mono font-bold text-amber-700">{row.vatAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="grid grid-cols-[1fr_50px_65px_65px] px-2.5 py-1.5 bg-slate-50 border-t border-slate-200">
                <span className="font-black text-[9px] text-slate-600 uppercase tracking-widest">Bill Total</span>
                <span className="col-span-2" />
                <span className="text-right font-mono font-black text-slate-900">{row.amount.toFixed(2)}</span>
              </div>
            </div>
          )}

          {/* Journal Lines */}
          {jLines.length > 0 && (
            <div className="rounded-xl border border-blue-100/60 overflow-hidden text-[10px]">
              <div className="bg-blue-50/50 px-2.5 py-1.5 border-b border-blue-100">
                <span className="font-black text-[8px] uppercase tracking-widest text-blue-600">Auto Journal — DR / CR</span>
              </div>
              {jLines.map((line, i) => (
                <div key={line.id ?? i} className="grid grid-cols-[1fr_70px_70px] items-center px-2.5 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/40">
                  <div>
                    <span className="font-semibold text-slate-700">{line.account?.name ?? "—"}</span>
                    {line.description && <p className="text-[8px] text-slate-400 italic truncate">{line.description}</p>}
                  </div>
                  <span className="text-right font-mono text-sky-700 font-bold">
                    {line.debit > 0 ? line.debit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                  </span>
                  <span className="text-right font-mono text-emerald-600 font-bold">
                    {line.credit > 0 ? line.credit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Payment History */}
          {payments.length > 0 && (
            <div className="rounded-xl border border-emerald-100/60 overflow-hidden text-[10px]">
              <div className="bg-emerald-50/50 px-2.5 py-1.5 border-b border-emerald-100 flex items-center justify-between">
                <span className="font-black text-[8px] uppercase tracking-widest text-emerald-600">Payments Made</span>
                <span className="text-[8px] font-bold text-emerald-600 font-mono">
                  Paid: AED {row.amountPaid.toFixed(2)}
                  {outstanding > 0.01 && <span className="text-amber-600 ml-2">· Due: AED {outstanding.toFixed(2)}</span>}
                </span>
              </div>
              {payments.map(p => (
                <div key={p.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-2 px-2.5 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/40">
                  <CheckCircle className="h-3 w-3 text-emerald-500 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-700">{p.paymentNumber}</span>
                    <p className="text-[8px] text-slate-400">
                      {p.account?.name} · {p.paymentMode.replace("_"," ")}
                      {p.reference ? ` · ${p.reference}` : ""}
                      {p.dueDate ? ` · Due: ${format(new Date(p.dueDate), "dd MMM yy")}` : ""}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">{p.amount.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

export const columns: ColumnDef<VendorBillRow>[] = [
  {
    accessorKey: "billNumber",
    header: "Bill #",
    cell: ({ row }) => (
      <div className="font-mono text-[#17686F] font-bold text-sm">{row.getValue("billNumber")}</div>
    ),
  },
  {
    accessorKey: "vendorName",
    header: "Vendor",
    cell: ({ row }) => (
      <div>
        <p className="font-semibold text-slate-900">{row.getValue("vendorName")}</p>
        {row.original.dueDate && (
          <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
            <Clock className="h-2.5 w-2.5" />
            Due {format(new Date(row.original.dueDate), "dd MMM yyyy")}
          </p>
        )}
      </div>
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => (
      <span className="text-slate-600 font-medium text-sm">
        {format(new Date(row.getValue("date")), "dd MMM yyyy")}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const s = row.getValue("status") as string
      const cls = s === "PAID"    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : s === "PARTIAL" ? "bg-amber-50 text-amber-700 border-amber-200"
                : s === "OPEN"    ? "bg-blue-50 text-blue-700 border-blue-200"
                :                   "bg-slate-50 text-slate-600 border-slate-200"
      return (
        <Badge variant="outline" className={`${cls} font-black tracking-widest text-[9px] uppercase`}>
          {s}
        </Badge>
      )
    },
  },
  {
    id: "splitup",
    header: "Items & Journal",
    cell: ({ row }) => <BillSplitup row={row.original} />,
  },
  {
    accessorKey: "amountPaid",
    header: () => <div className="text-right">Paid (AED)</div>,
    cell: ({ row }) => {
      const paid  = row.original.amountPaid
      const total = row.original.amount
      const pct   = total > 0 ? Math.min(100, (paid / total) * 100) : 0
      return (
        <div className="text-right space-y-1 min-w-[90px]">
          <span className="font-mono font-bold text-emerald-600 text-sm">
            {paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
          <div className="h-1 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-emerald-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-right">Total (AED)</div>,
    cell: ({ row }) => (
      <div className="text-right font-mono font-black text-slate-900 text-sm">
        {row.original.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
      </div>
    ),
  },
  {
    id: "actions",
    header: "",
    cell: ({ row }) => {
      const bill     = row.original
      const accounts = bill._accounts ?? []
      const isPaid   = bill.amountPaid >= bill.amount - 0.01
      return (
        <div className="flex items-center gap-2">
          {!isPaid && (
            <PayBillDialog
              bill={bill}
              accounts={accounts}
            />
          )}
          {isPaid && (
            <span className="flex items-center gap-1 text-[10px] font-black text-emerald-600 px-2 py-1">
              <CheckCircle className="h-3.5 w-3.5" /> Paid
            </span>
          )}
          <Link
            href="/dashboard/accounts/journals"
            className="flex items-center gap-1 text-[10px] font-black text-slate-400 hover:text-[#17686F] transition-colors px-2 py-1 rounded-lg hover:bg-slate-50"
          >
            <ExternalLink className="h-3 w-3" />
            Journal
          </Link>
        </div>
      )
    },
  },
]
