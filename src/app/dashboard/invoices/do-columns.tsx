"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Calendar, Eye, Edit3, CheckCircle2, Clock, Receipt } from "lucide-react"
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
  revision: number
  authorizedBySignature: string | null
  invoices: { id: string }[]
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
  items: {
    qtyDelivered: number
    jobOrderItem?: {
      unitPrice: number
    } | null
  }[]
}

export const doColumns: ColumnDef<DeliveryOrderRow>[] = [
  {
    accessorKey: "doNumber",
    header: "Delivery Order",
    cell: ({ row, table }) => {
      const dOrder = row.original
      const displayDoNumber = dOrder.doNumber
      const admins = (table.options.meta as any)?.admins || []
      
      return (
        <div className="flex items-center gap-2 py-1 pr-2 min-w-[150px] whitespace-nowrap">
          <div className="h-9 w-9 rounded-xl bg-amber-500 flex items-center justify-center text-white font-black text-[9px] shadow-md shadow-amber-500/20 flex-shrink-0">
            DO
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/dashboard/delivery-orders/${dOrder.id}`}
                className="text-[12px] font-bold text-[#1D3534] tracking-tight leading-none hover:text-amber-600 transition-colors"
              >
                {displayDoNumber}
              </Link>
              <Link href={`/dashboard/delivery-orders/${dOrder.id}`} title="View">
                <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-amber-600 transition-colors cursor-pointer" />
              </Link>
              <EditDeliveryOrderDialog existingDo={dOrder} admins={admins} customTrigger={
                <Edit3 className="h-3.5 w-3.5 text-slate-400 hover:text-amber-600 transition-colors cursor-pointer" />
              } />
            </div>
            <div className="flex flex-col mt-1">
              <Link
                href={`/dashboard/job-orders/${dOrder.jobOrder?.id}`}
                className="text-[9px] font-bold text-amber-600 uppercase tracking-wide hover:underline"
              >
                {dOrder.jobOrder?.jobOrderNumber || "JOB ORDER"}
              </Link>
              <div className="flex items-center gap-1.5 text-slate-400 font-medium mt-0.5">
                <Calendar className="h-2.5 w-2.5 opacity-60" />
                <span className="text-[9px] whitespace-nowrap">{format(new Date(dOrder.date), 'MMM d, yyyy')}</span>
              </div>
            </div>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "grandTotal",
    header: "Value",
    cell: ({ row }) => {
      const dOrder = row.original
      const totalItems = dOrder.items.reduce((acc: number, item: any) => acc + (item.qtyDelivered * (item.jobOrderItem?.unitPrice || 0)), 0)
      
      return (
        <div className="flex flex-col py-1 whitespace-nowrap">
          <span className="text-[9px] font-black text-amber-600 opacity-60">AED</span>
          <span className="text-[11px] font-black text-amber-600">
            {totalItems.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
  {
    id: "client",
    header: "Client",
    cell: ({ row }) => {
      const name = row.original.jobOrder?.quotation?.enquiry?.client?.name || row.original.jobOrder?.client?.name || "DIRECT CLIENT"
      const clientCode = row.original.jobOrder?.quotation?.enquiry?.client?.clientCode || row.original.jobOrder?.client?.clientCode || "—"
      return (
        <div className="flex flex-col py-1 min-w-0">
          <span className="font-bold text-[10px] text-[#2D3436] leading-tight truncate max-w-[110px]">{name}</span>
          <span className="text-[8px] font-medium text-slate-400 truncate max-w-[110px]">{clientCode}</span>
        </div>
      )
    },
  },
  {
    id: "revision",
    header: "Revision",
    cell: ({ row }) => {
      const dOrder = row.original
      const revNumber = dOrder.revision || 0
      return (
        <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-md tracking-widest">
          REV{revNumber}
        </span>
      )
    },
  },
  {
    header: "Internal Status",
    cell: ({ row }) => {
      const dOrder = row.original
      const isSigned = !!dOrder.authorizedBySignature
      if (isSigned) {
        return (
          <div className="scale-[0.82] origin-left pr-2">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest text-emerald-600 border-emerald-200 bg-emerald-50">
              <CheckCircle2 className="h-3 w-3" />
              Authorized
            </div>
          </div>
        )
      }
      return (
        <div className="scale-[0.82] origin-left pr-2">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest text-amber-600 border-amber-200 bg-amber-50">
            <Clock className="h-3 w-3" />
            Awaiting Signature
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status || "DRAFT"
      const isIssued = status === "ISSUED"
      return (
        <div className="scale-[0.82] origin-left pr-2">
           <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest ${isIssued ? 'text-indigo-600 border-indigo-200 bg-indigo-50' : 'text-slate-500 border-slate-200 bg-slate-50'}`}>
             <span className={`h-1.5 w-1.5 rounded-full ${isIssued ? 'bg-indigo-500' : 'bg-slate-400'}`}></span>
             {status}
           </div>
        </div>
      )
    }
  },
  {
    header: "Billing",
    cell: ({ row }) => {
      const dOrder = row.original
      const isInvoiced = dOrder.invoices && dOrder.invoices.length > 0
      return (
        <div className="scale-[0.82] origin-left pr-3">
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest ${isInvoiced ? 'text-emerald-600 border-emerald-200 bg-emerald-50' : 'text-slate-400 border-slate-200 bg-slate-50 opacity-60 grayscale'}`}>
            <Receipt className="h-3 w-3" />
            {isInvoiced ? "Billed" : "Unbilled"}
          </div>
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6">Action</div>,
    cell: ({ row }) => {
      return (
        <div className="flex items-center justify-end pr-6 gap-2">
          <Link href={`/dashboard/delivery-orders/${row.original.id}`}>
            <Button 
              variant="outline"
              size="sm" 
              className="h-8 px-4 rounded-xl border-slate-200 text-[#636E72] font-bold hover:border-amber-500 hover:text-amber-600 transition-all text-[9px] uppercase tracking-widest shadow-none"
            >
               View DO
            </Button>
          </Link>
        </div>
      )
    },
  },
]
