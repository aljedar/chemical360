"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Send, MessageSquare, User, Calendar, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { format } from "date-fns"

export type EnquiryRow = {
  id: string
  enquiryNumber: string
  status: string
  isClosed: boolean
  createdAt: Date
  client: {
    name: string
    email: string | null
    phone: string | null
    clientCode: string | null
  }
  quotations: {
    id: string
    status: string
  }[]
}

export const columns: ColumnDef<EnquiryRow>[] = [
  {
    accessorKey: "enquiryNumber",
    header: "Enquiry",
    cell: ({ row }) => {
      const num = row.getValue("enquiryNumber") as string
      return (
        <div className="flex items-center gap-4 py-1">
          <div className="h-10 w-10 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[10px] shadow-md shadow-[#17686F]/20 group-hover:scale-110 transition-transform flex-shrink-0">
            {num.substring(0, 3).toUpperCase()}
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-bold text-[#1D3534] tracking-tight leading-none">{num}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 flex items-center gap-1">
              <MessageSquare className="h-2.5 w-2.5" /> ID Log
            </span>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "client.name",
    header: "Client",
    cell: ({ row }) => {
      const client = row.original.client
      return (
        <div className="flex items-center gap-3 py-1">
          <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-[#17686F] border border-slate-100 shrink-0">
            <User className="h-4 w-4" />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="font-bold text-[13px] text-[#2D3436] leading-tight truncate">{client.name}</span>
            <span className="text-[11px] font-medium text-slate-400 truncate">{client.email || client.phone || client.clientCode || "Unassigned"}</span>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Review Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <div className="flex items-center">
          <Badge className={`rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest border-0 transition-all ${
            status === "NEW" ? "bg-indigo-50 text-indigo-600 hover:bg-indigo-100" :
            status === "UNDER_REVIEW" ? "bg-amber-50 text-amber-600 hover:bg-amber-100" :
            status === "APPROVED" ? "bg-emerald-50 text-emerald-600 hover:bg-emerald-100" :
            "bg-rose-50 text-rose-600 hover:bg-rose-100"
          }`}>
            {status.replace('_', ' ')}
          </Badge>
        </div>
      )
    },
  },
  {
    accessorKey: "isClosed",
    header: "Final Status",
    cell: ({ row }) => {
      const isClosed = row.original.isClosed
      return (
        <div className="flex items-center">
          {isClosed ? (
            <Badge className="rounded-xl px-3 py-1 font-black uppercase text-[9px] tracking-widest bg-slate-800 text-slate-100 hover:bg-slate-700">
              CLOSED
            </Badge>
          ) : (
            <Badge className="rounded-xl px-3 py-1 font-black uppercase text-[9px] tracking-widest bg-emerald-100 text-emerald-700 border border-emerald-200">
              ACTIVE
            </Badge>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "createdAt",
    header: "Added",
    cell: ({ row }) => {
      const date = new Date(row.getValue("createdAt"))
      return (
        <div className="flex items-center gap-2 text-[#636E72] font-medium py-1">
          <Calendar className="h-3.5 w-3.5 opacity-40 shrink-0" />
          <span className="text-[12px]">{format(date, 'MMM d, yyyy')}</span>
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6"></div>,
    cell: ({ row }) => {
      const enquiry = row.original
      return (
        <div className="flex items-center justify-end gap-2 pr-6 py-1">
          {enquiry.status === "APPROVED" && (
            <Link href={`/dashboard/quotations/new?enquiryId=${enquiry.id}`}>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-10 px-4 rounded-xl text-[#17686F] hover:bg-[#17686F]/5 text-[10px] uppercase font-bold tracking-widest gap-2"
              >
                <Send className="h-3.5 w-3.5" /> Quote
              </Button>
            </Link>
          )}
          {enquiry.quotations?.find(q => q.status === "APPROVED") && (
            <Link href={`/dashboard/quotations/${enquiry.quotations.find(q => q.status === "APPROVED")?.id}`}>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-10 px-4 rounded-xl text-emerald-600 hover:bg-emerald-50 text-[10px] uppercase font-bold tracking-widest gap-2"
              >
                <FileText className="h-3.5 w-3.5" /> View Quote
              </Button>
            </Link>
          )}
          <Link href={`/dashboard/enquiries/${enquiry.id}`}>
            <Button 
              variant="outline"
              size="sm" 
              className="h-10 px-4 rounded-xl border-slate-200 text-[#636E72] font-bold hover:border-[#17686F] hover:text-[#17686F] transition-all text-[10px] uppercase tracking-widest"
            >
               View
            </Button>
          </Link>
        </div>
      )
    },
  },
]
