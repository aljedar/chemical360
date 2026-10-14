"use client"

import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ExternalLink, ChevronDown, ChevronUp } from "lucide-react"
import { useState } from "react"
import { PaymentVoucherDialog } from "@/components/documents/payment-voucher-dialog"

type JournalLine = { id: string; debit: number; credit: number; account: { name: string; accountNumber: string } | null }

export type VendorPaymentRow = {
  id: string
  paymentNumber: string
  date: Date
  amount: number
  reference: string | null
  paymentMode: string
  bill?: { id: string; billNumber: string; vendorName: string } | null
  account?: { name: string } | null
  journalEntry?: { id: string; lines: JournalLine[] } | null
}

function JournalSplitup({ row }: { row: VendorPaymentRow }) {
  const [open, setOpen] = useState(false)
  const lines = row.journalEntry?.lines ?? []

  if (lines.length === 0) return <span className="text-slate-300 text-xs">—</span>

  return (
    <div className="py-1 min-w-[240px]">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-1 text-[11px] font-black text-slate-500 hover:text-[#17686F] transition-colors group"
      >
        {open
          ? <ChevronUp className="h-3 w-3 inline" />
          : <ChevronDown className="h-3 w-3 inline" />}
        <span className="ml-1 group-hover:text-[#17686F]">{lines.length} Ledger Lines</span>
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-slate-100 overflow-hidden text-[10px]">
          <div className="grid grid-cols-[1fr_auto_auto] bg-slate-100/70 px-2.5 py-1 border-b border-slate-200">
            <span className="font-black text-[8px] uppercase tracking-widest text-slate-400">Account</span>
            <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right pr-2">DR</span>
            <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">CR</span>
          </div>
          {lines.map((line, i) => (
            <div key={line.id ?? i} className="grid grid-cols-[1fr_auto_auto] items-center px-2.5 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
              <span className="font-semibold text-slate-700 truncate" title={line.account?.name ?? "—"}>
                {line.account?.name ?? "—"}
              </span>
              <span className="text-right pr-2 font-mono text-sky-700 font-bold min-w-[60px]">
                {line.debit > 0 ? line.debit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
              </span>
              <span className="text-right font-mono text-emerald-600 font-bold min-w-[60px]">
                {line.credit > 0 ? line.credit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
              </span>
            </div>
          ))}
          {/* Footer totals */}
          <div className="grid grid-cols-[1fr_auto_auto] px-2.5 py-1.5 bg-slate-50 border-t border-slate-200">
            <span className="font-black text-[8px] uppercase tracking-widest text-slate-500">Total</span>
            <span className="text-right pr-2 font-mono font-black text-sky-700 min-w-[60px]">
              {lines.reduce((s, l) => s + l.debit, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-right font-mono font-black text-emerald-600 min-w-[60px]">
              {lines.reduce((s, l) => s + l.credit, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export const columns: ColumnDef<VendorPaymentRow>[] = [
  {
    accessorKey: "paymentNumber",
    header: "Payment #",
    cell: ({ row }) => (
      <PaymentVoucherDialog
        paymentId={row.original.id}
        trigger={
          <button className="font-mono text-blue-700 font-bold hover:underline text-left cursor-pointer transition-colors">
            {row.getValue("paymentNumber")}
          </button>
        }
      />
    ),
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => (
      <span className="text-slate-600 font-medium">
        {format(new Date(row.getValue("date")), "MMM d, yyyy")}
      </span>
    ),
  },
  {
    accessorKey: "bill",
    header: "Vendor Bill",
    cell: ({ row }) => {
      const bill = row.original.bill
      if (!bill) return <span className="text-slate-400 italic">No Bill</span>
      return (
        <Link href="/dashboard/accounts/vendor-bills" className="flex items-start gap-1 group">
          <div>
            <div className="font-bold text-[#17686F] group-hover:underline">{bill.billNumber}</div>
            <div className="text-[10px] text-slate-500 uppercase tracking-wider">{bill.vendorName}</div>
          </div>
          <ExternalLink className="h-3 w-3 text-slate-400 group-hover:text-[#17686F] mt-0.5 shrink-0" />
        </Link>
      )
    },
  },
  {
    accessorKey: "account",
    header: "Paid From",
    cell: ({ row }) => {
      const acc = row.original.account
      if (!acc) return null
      return <div className="font-medium text-slate-600">{acc.name}</div>
    },
  },
  {
    accessorKey: "paymentMode",
    header: "Mode",
    cell: ({ row }) => {
      const mode = row.getValue("paymentMode") as string
      return (
        <Badge variant="outline" className="bg-slate-50 text-slate-600 font-bold tracking-widest text-[9px] uppercase border-slate-200">
          {mode.replace('_', ' ')}
        </Badge>
      )
    },
  },
  {
    accessorKey: "reference",
    header: "Reference",
    cell: ({ row }) => <div className="text-slate-500 font-mono text-xs">{row.getValue("reference") || "—"}</div>,
  },
  {
    id: "splitup",
    header: "Journal Splitup",
    cell: ({ row }) => <JournalSplitup row={row.original} />,
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-right">Amount (AED)</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"))
      return (
        <div className="text-right font-mono font-bold text-blue-600">
          {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right">Action</div>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <PaymentVoucherDialog paymentId={row.original.id} />
      </div>
    ),
  },
]

