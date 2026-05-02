"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { User, Link2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export type PurchaseOrderRow = {
  id: string
  status: string
  supplier: {
    name: string | null
  } | null
  jobOrder: {
    id: string
    quotation: {
      enquiry: {
        client: {
          name: string
        }
      }
    }
  } | null
}

export const columns: ColumnDef<PurchaseOrderRow>[] = [
  {
    accessorKey: "id",
    header: "Purchase Order",
    cell: ({ row }) => {
      const po = row.original
      return (
        <div className="flex items-center gap-4 py-1">
          <div className="h-10 w-10 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[10px] shadow-md shadow-[#17686F]/20 group-hover:scale-110 transition-transform flex-shrink-0">
            PO
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-bold text-[#1D3534] tracking-tight leading-none uppercase">PO-{po.id.slice(0, 4)}</span>
            <span className="text-[10px] font-bold text-[#17686F] uppercase tracking-widest mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity">External Registry</span>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "supplier.name",
    header: "Supplier",
    cell: ({ row }) => {
      const name = row.original.supplier?.name || "Undefined"
      return (
        <div className="flex items-center gap-3 py-1">
          <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-[#17686F] border border-slate-100 shrink-0">
            <User className="h-4 w-4" />
          </div>
          <span className="font-bold text-[13px] text-[#2D3436] leading-tight truncate">{name}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "jobOrder.id",
    header: "Operation Link",
    cell: ({ row }) => {
      const po = row.original
      const joId = po.jobOrder?.id.slice(0, 4).toUpperCase() || "N/A"
      const clientName = po.jobOrder?.quotation.enquiry.client.name || "N/A"
      return (
        <div className="flex flex-col gap-1.5 py-1">
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="rounded-lg px-2 py-0.5 border-slate-100 bg-slate-50 text-[#1D3534] font-black text-[9px] tracking-widest uppercase">
              JO-{joId}
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Link2 className="h-3 w-3 text-slate-300" />
            <span className="text-[11px] font-medium text-slate-400 truncate max-w-[120px]">{clientName}</span>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <Badge className={`rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest border-0 transition-all ${
          status === "DELIVERED" ? "bg-emerald-50 text-emerald-600" :
          status === "CONFIRMED" ? "bg-sky-50 text-sky-600" :
          status === "SENT" ? "bg-[#17686F]/10 text-[#17686F]" :
          status === "DRAFT" ? "bg-slate-50 text-slate-500" :
          "bg-slate-50 text-slate-400"
        }`}>
          {status}
        </Badge>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6"></div>,
    cell: ({ row }) => {
      return (
        <div className="flex items-center justify-end pr-6">
          <Link href={`/dashboard/procurement/${row.original.id}`}>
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
