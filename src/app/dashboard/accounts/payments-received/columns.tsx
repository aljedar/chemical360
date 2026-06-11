"use client"

import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"

export type PaymentReceiptRow = {
  id: string
  receiptNumber: string
  date: Date
  amount: number
  reference: string | null
  paymentMode: string
  invoice?: { invoiceNumber: string; clientName: string | null } | null
  account?: { name: string } | null
}

export const columns: ColumnDef<PaymentReceiptRow>[] = [
  {
    accessorKey: "receiptNumber",
    header: "Receipt #",
    cell: ({ row }) => <div className="font-mono text-slate-700 font-bold">{row.getValue("receiptNumber")}</div>,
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
    accessorKey: "invoice",
    header: "Invoice",
    cell: ({ row }) => {
      const inv = row.original.invoice
      if (!inv) return <span className="text-slate-400 italic">No Invoice</span>
      return (
        <div>
          <div className="font-bold text-slate-700">{inv.invoiceNumber}</div>
          <div className="text-[10px] text-slate-500 uppercase tracking-wider">{inv.clientName}</div>
        </div>
      )
    },
  },
  {
    accessorKey: "account",
    header: "Deposit Account",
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
    cell: ({ row }) => <div className="text-slate-500 font-mono text-xs">{row.getValue("reference") || "-"}</div>,
  },
  {
    accessorKey: "amount",
    header: () => <div className="text-right">Amount (AED)</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"))
      return (
        <div className="text-right font-mono font-bold text-emerald-600">
          {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      )
    },
  },
]
