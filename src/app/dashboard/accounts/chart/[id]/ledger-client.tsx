"use client"

import { DataTable } from "../../../enquiries/data-table"
import { ColumnDef } from "@tanstack/react-table"
import { Calendar, FileText, Hash, ArrowDownRight, ArrowUpRight } from "lucide-react"

type LedgerLineRow = {
  id: string;
  debit: number;
  credit: number;
  journalEntry: {
    date: Date;
    description: string;
    reference: string | null;
  };
  account?: {
    id: string;
    name: string;
    accountNumber: string;
  };
}

const columns: ColumnDef<LedgerLineRow>[] = [
  {
    accessorKey: "journalEntry.date",
    header: "Date",
    cell: ({ row }) => {
      const date = new Date(row.original.journalEntry.date)
      return (
        <div className="flex items-center gap-2 py-1 min-w-[120px]">
          <Calendar className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-xs font-bold text-slate-600">
            {date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
          </span>
        </div>
      )
    },
  },
  {
    id: "entry_description",
    accessorFn: (row) => row.journalEntry.description,
    header: "Transaction Description",
    cell: ({ row }) => {
      const acc = row.original.account;
      return (
        <div className="flex items-center gap-3 py-1 min-w-[250px] max-w-[400px]">
          <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-slate-500 shrink-0 border border-slate-100">
            <FileText className="h-4 w-4" />
          </div>
          <div className="flex flex-col truncate">
            <span className="font-bold text-[13px] text-[#2D3436] truncate">{row.original.journalEntry.description}</span>
            {acc && (
              <span className="text-[10px] text-slate-400 font-bold tracking-tight uppercase leading-none mt-1">
                {acc.accountNumber} — {acc.name}
              </span>
            )}
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "journalEntry.reference",
    header: "Reference",
    cell: ({ row }) => {
      const ref = row.original.journalEntry.reference
      if (!ref) return <span className="text-slate-300 text-xs font-bold">—</span>
      return (
        <div className="flex items-center gap-2 py-1">
          <Hash className="h-3.5 w-3.5 text-slate-400" />
          <span className="text-[12px] font-bold text-slate-500">{ref}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "debit",
    header: () => <div className="text-right">Debit</div>,
    cell: ({ row }) => {
      const amount = row.original.debit
      if (amount === 0) return <div className="text-right text-slate-300 font-bold text-xs">—</div>
      
      return (
        <div className="flex items-center justify-end gap-1.5 py-1">
          <ArrowDownRight className="h-3.5 w-3.5 text-emerald-500" />
          <span className="font-black text-[13px] text-[#1D3534]">
            {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "credit",
    header: () => <div className="text-right">Credit</div>,
    cell: ({ row }) => {
      const amount = row.original.credit
      if (amount === 0) return <div className="text-right text-slate-300 font-bold text-xs">—</div>
      
      return (
        <div className="flex items-center justify-end gap-1.5 py-1">
          <ArrowUpRight className="h-3.5 w-3.5 text-rose-500" />
          <span className="font-black text-[13px] text-[#1D3534]">
            {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
]

export function LedgerClient({ data }: { data: LedgerLineRow[] }) {
  return (
    <DataTable 
      columns={columns} 
      data={data} 
      filterColumn="entry_description"
      searchPlaceholder="Search transactions..."
    />
  )
}
