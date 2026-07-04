"use client"

import { ColumnDef } from "@tanstack/react-table"
import { User, Calendar, TrendingUp } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
/* eslint-disable @typescript-eslint/no-explicit-any */
import { format } from "date-fns"

export type InvoiceRow = {
  id: string
  invoiceNumber: string
  type: string
  revision: number
  authorizedBySignature: string | null
  amount: number
  status: string
  issuedAt: Date
  dueDate: Date | null
  jobOrder?: {
    id: string
    quotation?: {
      enquiry: {
        client: {
          name: string
        }
      }
    } | null
  } | null
  quotation?: {
    id: string
    enquiry: {
      client: {
        name: string
      }
    }
  } | null
}

export const columns: ColumnDef<InvoiceRow>[] = [
  {
    accessorKey: "invoiceNumber",
    header: "Invoice",
    cell: ({ row }) => {
      const inv = row.original
      return (
        <div className="flex items-center gap-4 py-1 min-w-[200px]">
          <div className="h-10 w-10 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[10px] shadow-md shadow-[#17686F]/20 group-hover:scale-110 transition-transform flex-shrink-0">
            IV
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[14px] font-bold text-[#1D3534] tracking-tight leading-none uppercase truncate">{inv.invoiceNumber}</span>
            <span className="text-[10px] font-bold text-[#17686F] uppercase tracking-widest mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity truncate">
                {inv.jobOrder ? `JO-${inv.jobOrder.id.slice(0, 4)}` : inv.quotation ? `QU-${inv.quotation.id.slice(0, 4)}` : "DIRECT"}
            </span>
          </div>
        </div>
      )
    },
  },
  {
    id: "client",
    accessorFn: (row) => row.jobOrder?.quotation?.enquiry?.client?.name || row.quotation?.enquiry?.client?.name || "DIRECT CLIENT",
    header: "Client",
    cell: ({ row }) => {
      const name = row.original.jobOrder?.quotation?.enquiry?.client?.name || row.original.quotation?.enquiry?.client?.name || "Client Undefined"
      return (
        <div className="flex items-center gap-3 py-1 min-w-[180px]">
          <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-[#17686F] border border-slate-100 shrink-0">
            <User className="h-4 w-4" />
          </div>
          <span className="font-bold text-[13px] text-[#2D3436] leading-tight truncate">{name}</span>
        </div>
      )
    },
  },
  {
    id: "revision",
    header: () => <div className="text-left text-[#636E72] font-bold text-[10px] uppercase tracking-widest pl-2">Revision / Issue</div>,
    cell: ({ row }) => {
      const inv = row.original
      if (inv.type !== "PROFORMA") return <div className="pl-2">-</div>
      
      const isSigned = !!inv.authorizedBySignature
      return (
        <div className="flex flex-col py-1 pl-2">
          <span className="text-[11px] font-bold text-[#1D3534]">REV {inv.revision} - <span className={isSigned ? "text-emerald-600" : "text-amber-600"}>{isSigned ? "Issued" : "NOT SIGNED"}</span></span>
        </div>
      )
    }
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const inv = row.original
      const overdueDate = inv.dueDate ? new Date(inv.dueDate) : null
      const isOverdue = inv.status === "SENT" && overdueDate && overdueDate < new Date()
      
      return (
        <div className="flex items-center gap-2 py-1">
          <Badge className={`rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest border border-current/10 transition-all ${
            inv.status === "PAID" || inv.status === "APPROVED" ? "bg-emerald-50/80 text-emerald-600 shadow-sm shadow-emerald-100" :
            inv.status === "PENDING" ? "bg-amber-50 text-amber-600 shadow-sm shadow-amber-100" :
            inv.status === "SENT" ? "bg-[#17686F]/10 text-[#17686F] shadow-sm shadow-[#17686F]/5" :
            inv.status === "DRAFT" ? "bg-slate-50 text-slate-500" :
            "bg-slate-50 text-slate-400"
          }`}>
            {inv.status}
          </Badge>
          {isOverdue && (
            <Badge className="rounded-xl bg-orange-50 text-orange-600 border border-orange-200 font-black uppercase text-[8px] tracking-[0.2em] px-2.5 py-1 animate-pulse">
              Overdue
            </Badge>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "amount",
    header: "Amount",
    cell: ({ row }) => {
      const amount = row.original.amount
      return (
        <div className="flex items-center gap-2 text-[#17686F] font-black tracking-tight py-1">
          <TrendingUp className="h-4 w-4" />
          <span className="text-[13px] uppercase">
            AED {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "dueDate",
    header: "Due",
    cell: ({ row }) => {
      const date = row.original.dueDate
      return (
        <div className="flex items-center gap-2 text-[#636E72] font-medium py-1">
          <Calendar className="h-3.5 w-3.5 opacity-40 shrink-0" />
          <span className="text-[12px]">{date ? format(new Date(date), 'MMM d, yyyy') : "—"}</span>
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6"></div>,
    cell: ({ row }) => {
      return (
        <div className="flex items-center justify-end pr-6">
          <Link href={`/dashboard/invoices/${row.original.id}`}>
            <Button 
              variant="outline"
              size="sm" 
              className="h-10 px-4 rounded-xl border-slate-200 text-[#636E72] font-bold hover:border-[#17686F] hover:text-[#17686F] transition-all text-[10px] uppercase tracking-widest shadow-none"
            >
               View
            </Button>
          </Link>
        </div>
      )
    },
  },
]
