"use client"

import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { ExternalLink, ChevronDown, ChevronUp } from "lucide-react"
import { useState } from "react"

type BillLine = { id: string; debit: number; credit: number; account: { name: string; accountNumber: string } | null }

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
  account?: { name: string } | null
  items?: { id: string; description: string; quantity: number; unitPrice: number; total: number }[]
  journalEntry?: { id: string; lines: BillLine[] } | null
}

/* ── Collapsible bill line items ── */
function BillItemsSplitup({ row }: { row: VendorBillRow }) {
  const [open, setOpen] = useState(false)
  const items  = row.items ?? []
  const jLines = row.journalEntry?.lines ?? []

  if (items.length === 0 && jLines.length === 0) return <span className="text-slate-300 text-xs">—</span>

  return (
    <div className="py-1 min-w-[260px] space-y-1">
      {/* Toggle for bill line items */}
      {items.length > 0 && (
        <>
          <button
            onClick={() => setOpen(o => !o)}
            className="flex items-center gap-1 text-[11px] font-black text-slate-500 hover:text-[#17686F] transition-colors group"
          >
            {open ? <ChevronUp className="h-3 w-3 inline" /> : <ChevronDown className="h-3 w-3 inline" />}
            <span className="group-hover:text-[#17686F]">{items.length} Item{items.length !== 1 ? "s" : ""}</span>
          </button>
          {open && (
            <div className="rounded-xl border border-slate-100 overflow-hidden text-[10px]">
              <div className="grid grid-cols-[1fr_60px_70px_70px] bg-slate-100/70 px-2.5 py-1 border-b border-slate-200">
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400">Description</span>
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">Qty</span>
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">Unit</span>
                <span className="font-black text-[8px] uppercase tracking-widest text-slate-400 text-right">Total</span>
              </div>
              {items.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_60px_70px_70px] items-center px-2.5 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                  <span className="font-semibold text-slate-700 truncate" title={item.description}>{item.description}</span>
                  <span className="text-right text-slate-500">{item.quantity}</span>
                  <span className="text-right font-mono text-slate-500">{item.unitPrice.toFixed(2)}</span>
                  <span className="text-right font-mono font-bold text-slate-700">{item.total.toFixed(2)}</span>
                </div>
              ))}
              {/* VAT row */}
              {row.vatAmount > 0 && (
                <div className="grid grid-cols-[1fr_60px_70px_70px] px-2.5 py-1.5 bg-amber-50/50 border-t border-slate-200">
                  <span className="font-black text-amber-700 text-[9px] uppercase tracking-widest">VAT (5%)</span>
                  <span className="col-span-2" />
                  <span className="text-right font-mono font-bold text-amber-700">{row.vatAmount.toFixed(2)}</span>
                </div>
              )}
              {/* Total row */}
              <div className="grid grid-cols-[1fr_60px_70px_70px] px-2.5 py-1.5 bg-slate-50 border-t border-slate-200">
                <span className="font-black text-slate-600 text-[9px] uppercase tracking-widest">Total</span>
                <span className="col-span-2" />
                <span className="text-right font-mono font-black text-slate-900">{row.amount.toFixed(2)}</span>
              </div>
            </div>
          )}
        </>
      )}

      {/* Journal entry ledger lines */}
      {jLines.length > 0 && open && (
        <div className="rounded-xl border border-slate-100 overflow-hidden text-[10px] mt-1">
          <div className="bg-[#17686F]/8 px-2.5 py-1 border-b border-slate-200">
            <span className="font-black text-[8px] uppercase tracking-widest text-[#17686F]">Journal Entry — DR / CR</span>
          </div>
          {jLines.map((line, i) => (
            <div key={line.id ?? i} className="grid grid-cols-[1fr_auto_auto] items-center px-2.5 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
              <span className="font-semibold text-slate-700 truncate" title={line.account?.name ?? "—"}>{line.account?.name ?? "—"}</span>
              <span className="text-right pr-2 font-mono text-sky-700 font-bold min-w-[60px]">
                {line.debit > 0 ? line.debit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
              </span>
              <span className="text-right font-mono text-emerald-600 font-bold min-w-[60px]">
                {line.credit > 0 ? line.credit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export const columns: ColumnDef<VendorBillRow>[] = [
  {
    accessorKey: "billNumber",
    header: "Bill #",
    cell: ({ row }) => (
      <div className="font-mono text-[#17686F] font-bold">
        {row.getValue("billNumber")}
      </div>
    ),
  },
  {
    accessorKey: "vendorName",
    header: "Vendor Name",
    cell: ({ row }) => <div className="font-medium text-slate-900">{row.getValue("vendorName")}</div>,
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
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      let colorClass = "bg-slate-50 text-slate-600 border-slate-200"
      if (status === "OPEN")    colorClass = "bg-blue-50 text-blue-700 border-blue-200"
      if (status === "PARTIAL") colorClass = "bg-amber-50 text-amber-700 border-amber-200"
      if (status === "PAID")    colorClass = "bg-emerald-50 text-emerald-700 border-emerald-200"
      return (
        <Badge variant="outline" className={`${colorClass} font-black tracking-widest text-[9px] uppercase`}>
          {status}
        </Badge>
      )
    },
  },
  {
    accessorKey: "account",
    header: "Expense Category",
    cell: ({ row }) => {
      const acc = row.original.account
      return <div className="text-slate-500 font-medium text-xs">{acc?.name || "—"}</div>
    },
  },
  {
    id: "splitup",
    header: "Items & Journal",
    cell: ({ row }) => <BillItemsSplitup row={row.original} />,
  },
  {
    accessorKey: "amountPaid",
    header: () => <div className="text-right">Paid (AED)</div>,
    cell: ({ row }) => {
      const paid = parseFloat(row.getValue("amountPaid"))
      return (
        <div className="text-right font-mono text-slate-500">
          {paid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      )
    },
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-right">Total (AED)</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"))
      return (
        <div className="text-right font-mono font-bold text-slate-900">
          {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      )
    },
  },
  {
    id: "viewJournal",
    header: "",
    cell: () => (
      <Link
        href="/dashboard/accounts/journals"
        className="flex items-center gap-1 text-[10px] font-black text-slate-400 hover:text-[#17686F] transition-colors px-2 py-1 rounded-lg hover:bg-slate-50"
        title="View linked journal entries"
      >
        <ExternalLink className="h-3 w-3" />
        Journal
      </Link>
    ),
  },
]
