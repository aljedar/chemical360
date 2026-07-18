"use client"

import { ColumnDef } from "@tanstack/react-table"
import { User, Calendar, Truck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
/* eslint-disable @typescript-eslint/no-explicit-any */
import { format } from "date-fns"
import { EditDeliveryOrderDialog } from "@/components/invoices/edit-delivery-order-dialog"

export type DeliveryOrderRow = {
  id: string
  doNumber: string
  status?: string | null
  date: Date
  jobOrder: {
    id: string
    jobOrderNumber: string | null
    client?: {
      name: string
      clientCode: string | null
    } | null
    quotation?: {
      enquiry: {
        client: {
          name: string
          clientCode: string | null
        }
      }
    } | null
  }
}

export const doColumns: ColumnDef<DeliveryOrderRow>[] = [
  {
    accessorKey: "doNumber",
    header: "Delivery Order",
    cell: ({ row }) => {
      const dOrder = row.original
      return (
        <div className="flex items-center gap-4 py-1 min-w-[200px]">
          <div className="h-10 w-10 rounded-xl bg-amber-500 flex items-center justify-center text-white font-black text-[10px] shadow-md shadow-amber-500/20 group-hover:scale-110 transition-transform flex-shrink-0">
            DO
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[14px] font-bold text-[#1D3534] tracking-tight leading-none uppercase truncate">{dOrder.doNumber}</span>
            <span className="text-[10px] font-bold text-amber-600 uppercase tracking-widest mt-1.5 truncate">
                {dOrder.jobOrder?.client?.clientCode || dOrder.jobOrder?.quotation?.enquiry?.client?.clientCode || "DIRECT"}
            </span>
          </div>
        </div>
      )
    },
  },
  {
    id: "client",
    header: "Client",
    cell: ({ row }) => {
      const name = row.original.jobOrder?.quotation?.enquiry?.client?.name || row.original.jobOrder?.client?.name || "DIRECT CLIENT"
      return (
        <div className="flex items-center gap-3 py-1 min-w-[180px]">
          <div className="h-8 w-8 rounded-lg bg-slate-50 flex items-center justify-center text-amber-600 border border-slate-100 shrink-0">
            <User className="h-4 w-4" />
          </div>
          <span className="font-bold text-[13px] text-[#2D3436] leading-tight truncate">{name}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "date",
    header: "Date Issued",
    cell: ({ row }) => {
      const date = row.original.date
      return (
        <div className="flex items-center gap-2 text-[#636E72] font-medium py-1">
          <Calendar className="h-3.5 w-3.5 opacity-40 shrink-0" />
          <span className="text-[12px]">{date ? format(new Date(date), 'MMM d, yyyy') : "—"}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status || "DRAFT"
      return (
        <Badge 
          className="text-[9px] uppercase tracking-widest font-black"
          variant={
            status === "ISSUED" ? "default" :
            status === "DRAFT" ? "outline" : "secondary"
          }
        >
          {status}
        </Badge>
      )
    }
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6"></div>,
    cell: ({ row }) => {
      const isDraft = !row.original.status || row.original.status === "DRAFT" || row.original.status === "NOT SIGNED"
      return (
        <div className="flex items-center justify-end pr-6 gap-2">
          {isDraft && (
            <EditDeliveryOrderDialog existingDo={row.original} />
          )}
          <Link href={`/dashboard/delivery-orders/${row.original.id}`}>
            <Button 
              variant="outline"
              size="sm" 
              className="h-10 px-4 rounded-xl border-slate-200 text-[#636E72] font-bold hover:border-amber-500 hover:text-amber-600 transition-all text-[10px] uppercase tracking-widest shadow-none"
            >
               View DO
            </Button>
          </Link>
        </div>
      )
    },
  },
]
