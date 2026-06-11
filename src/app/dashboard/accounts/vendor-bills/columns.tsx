"use client"

import { ColumnDef } from "@tanstack/react-table"
import { format } from "date-fns"
import { Badge } from "@/components/ui/badge"

export type VendorBillRow = {
  id: string
  billNumber: string
  vendorName: string
  date: Date
  dueDate: Date | null
  amount: number
  amountPaid: number
  status: string
  account?: { name: string } | null
}

export const columns: ColumnDef<VendorBillRow>[] = [
  {
    accessorKey: "billNumber",
    header: "Bill #",
    cell: ({ row }) => <div className="font-mono text-slate-700 font-bold">{row.getValue("billNumber")}</div>,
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
      
      if (status === "OPEN") colorClass = "bg-blue-50 text-blue-700 border-blue-200"
      if (status === "PARTIAL") colorClass = "bg-amber-50 text-amber-700 border-amber-200"
      if (status === "PAID") colorClass = "bg-emerald-50 text-emerald-700 border-emerald-200"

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
      return <div className="text-slate-500 font-medium text-xs">{acc?.name || "-"}</div>
    },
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
    header: () => <div className="text-right">Amount (AED)</div>,
    cell: ({ row }) => {
      const amount = parseFloat(row.getValue("amount"))
      return (
        <div className="text-right font-mono font-bold text-slate-900">
          {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </div>
      )
    },
  },
]
