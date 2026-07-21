"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Calendar, Eye, User } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { formatDate } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

export const columns: ColumnDef<any>[] = [
  {
    accessorKey: "doNumber",
    header: "Delivery Order",
    cell: ({ row }) => {
      const doNumberRaw = row.getValue("doNumber") as string
      const doNumber = doNumberRaw.split(' REV')[0]
      const order = row.original
      
      return (
        <div className="flex items-center gap-4 py-1 min-w-[200px]">
          <div className="h-10 w-10 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[10px] shadow-md shadow-[#17686F]/20 group-hover:scale-110 transition-transform flex-shrink-0">
            DO
          </div>
          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <Link href={`/dashboard/delivery-orders/${order.id}`} className="text-[14px] font-bold text-[#1D3534] tracking-tight leading-none uppercase truncate hover:text-[#17686F] transition-colors">
                {doNumber}
              </Link>
              <Link href={`/dashboard/delivery-orders/${order.id}`} title="View">
                <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
            </div>
            <div className="flex items-center gap-1.5 text-slate-400 font-medium mt-1">
              <Calendar className="h-2.5 w-2.5 opacity-60" />
              <span className="text-[9px] whitespace-nowrap uppercase tracking-widest">{formatDate(order.date)}</span>
            </div>
          </div>
        </div>
      )
    },
  },
  {
    id: "client",
    header: "Client",
    cell: ({ row }) => {
      const name = row.original.jobOrder?.client?.name || "Client Undefined"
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
      const isSigned = !!row.original.authorizedBySignature
      return (
        <div className="flex flex-col py-1 pl-2">
          <span className="text-[11px] font-bold text-[#1D3534]">
            Rev {row.original.revision} <span className="text-slate-400 font-normal mx-1">•</span> <span className={isSigned ? "text-emerald-600" : "text-amber-600"}>{isSigned ? "Issued" : "NOT SIGNED"}</span>
          </span>
        </div>
      )
    }
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      const variants: any = {
        DRAFT: "secondary",
        ISSUED: "default",
        DELIVERED: "default",
        PARTIAL: "outline"
      }
      return (
        <Badge variant={variants[status] || "secondary"} className="text-[10px] font-black uppercase tracking-widest rounded-full py-1">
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
          <Link href={`/dashboard/delivery-orders/${row.original.id}`}>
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
