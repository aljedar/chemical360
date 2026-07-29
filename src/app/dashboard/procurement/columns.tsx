"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { User, Link2, Box, CreditCard, Calendar, ClipboardCheck, Pencil, Eye, Edit3 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"
import { DeletePODialog } from "@/components/procurement/delete-po-dialog"
import * as React from "react"
import { ViewGRNHistoryDialog } from "@/components/procurement/view-grn-history-dialog"
import { PODownloadButton } from "@/components/procurement/po-download-button"
import { JobOrderSlideDrawer } from "@/components/job-orders/job-order-drawer"

export type PurchaseOrderRow = {
  id: string
  poNumber: string
  revision: number
  type: string
  controlStatus: string
  deliveryStatus: string
  totalCost: number
  createdAt: Date
  jobOrderId?: string
  grnNumber?: string
  supplier: {
    name: string | null
    country: string | null
    supplierCode?: string | null
  } | null
  jobOrder: {
    id: string
    jobOrderNumber?: string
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
    accessorKey: "poNumber",
    header: "Purchase Order",
    cell: ({ row }) => {
      const po = row.original
      return (
        <div className="flex items-center gap-4 py-1 group">
          <div className="h-10 w-10 rounded-xl bg-[#17686F] flex flex-col items-center justify-center text-white shadow-md shadow-[#17686F]/20 group-hover:scale-110 transition-transform flex-shrink-0">
             <span className="text-[8px] font-black opacity-60 leading-none mb-0.5">REV</span>
             <span className="text-[12px] font-black leading-none">{po.revision}</span>
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-3">
              <Link
                href={`/dashboard/procurement/${po.id}`}
                className="text-[14px] font-black text-[#1D3534] tracking-tight leading-none uppercase hover:text-[#17686F] transition-colors"
              >
                {po.poNumber}
              </Link>
              <Link href={`/dashboard/procurement/${po.id}`} title="View">
                <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
              <Link href={`/dashboard/procurement/${po.id}/edit`} title="Edit">
                <Edit3 className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">
               <Calendar className="h-3 w-3 text-slate-300" />
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{format(new Date(po.createdAt), "dd MMM yyyy")}</span>
            </div>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "supplier.name",
    header: "Supplier",
    cell: ({ row }) => {
      const supplier = row.original.supplier
      return (
        <div className="flex flex-col gap-1.5 py-1">
          <div className="flex items-center gap-2">
            <div className="h-5 w-5 rounded-md bg-slate-50 flex items-center justify-center text-[#17686F] border border-slate-100 shrink-0">
              <User className="h-3 w-3" />
            </div>
            <span className="font-black text-[13px] text-[#2D3436] leading-tight truncate max-w-[150px]">{supplier?.name || "Undefined"}</span>
          </div>
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-7">{supplier?.supplierCode || "N/A"}</span>
        </div>
      )
    },
  },
  {
    id: "revision",
    header: "Revision",
    cell: ({ row }) => {
      const po = row.original
      return (
        <span className="text-[10px] font-black text-slate-500 bg-slate-100 px-2 py-1 rounded-md tracking-widest uppercase">
          REV{po.revision}
        </span>
      )
    },
  },
  {
    accessorKey: "jobOrder.id",
    header: "Operation Link",
    cell: ({ row }) => {
      const po = row.original
      const type = po.type
      const joId = po.jobOrder?.jobOrderNumber || (po.jobOrder?.id ? `JO-${po.jobOrder.id.slice(0, 8).toUpperCase()}` : "N/A")
      const clientName = po.jobOrder?.quotation?.enquiry?.client?.name || "N/A"
      const realJoId = po.jobOrder?.id || po.jobOrderId
      
      return (
        <div className="flex flex-col gap-1.5 py-1">
          {type === "JOB_ORDER" && realJoId ? (
            <JobOrderSlideDrawer jobOrderId={realJoId} displayNumber={joId} clientName={clientName}>
              <div className="cursor-pointer group flex flex-col gap-1">
                <Badge variant="outline" className="rounded-lg px-2.5 py-1 border-0 font-black text-[9px] tracking-widest uppercase bg-[#17686F]/10 text-[#17686F] group-hover:bg-[#17686F] group-hover:text-white transition-all shadow-sm">
                  {joId}
                </Badge>
                <div className="flex items-center gap-1.5 opacity-70 group-hover:opacity-100 transition-opacity">
                  <Link2 className="h-3 w-3 text-slate-400 group-hover:text-[#17686F]" />
                  <span className="text-[11px] font-bold text-slate-500 group-hover:text-[#17686F] truncate max-w-[130px]">{clientName}</span>
                </div>
              </div>
            </JobOrderSlideDrawer>
          ) : (
            <Badge variant="outline" className={`rounded-lg px-2 py-0.5 border-0 font-black text-[9px] tracking-widest uppercase ${
              type === "MRO" ? "bg-amber-50 text-amber-600" :
              "bg-slate-50 text-slate-600"
            }`}>
              {type}
            </Badge>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "totalCost",
    header: "Amount",
    cell: ({ row }) => {
      const amount = row.original.totalCost
      const currency = (row.original as any).currency || "AED"
      return (
        <div className="flex items-center gap-2 py-1">
          <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100 shrink-0 font-bold text-[9px]">
            {currency}
          </div>
          <span className="font-black text-[14px] text-emerald-700 tracking-tight">
            {amount.toLocaleString('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "controlStatus",
    header: "Control Status",
    cell: ({ row }) => {
      const status = row.original.controlStatus
      return (
        <Badge className={`rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest border-0 transition-all ${
          status === "APPROVED" ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" :
          status === "REJECTED" ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" :
          status === "SENT_FOR_APPROVAL" ? "bg-[#17686F] text-white shadow-lg shadow-[#17686F]/20" :
          status === "TO_BE_MODIFIED" ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20" :
          "bg-slate-100 text-slate-500"
        }`}>
          {status.replace(/_/g, ' ')}
        </Badge>
      )
    },
  },
  {
    accessorKey: "deliveryStatus",
    header: "Delivery Status",
    cell: ({ row }) => {
      const status = row.original.deliveryStatus
      return (
        <Badge variant="outline" className={`rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest transition-all ${
          status === "DELIVERED" ? "border-emerald-200 bg-emerald-50/50 text-emerald-600" :
          status === "PARTIAL_DELIVERY" ? "border-amber-200 bg-amber-50/50 text-amber-600" :
          status === "IN_PROGRESS" ? "border-sky-200 bg-sky-50/50 text-sky-600" :
          status === "ON_HOLD" ? "border-rose-200 bg-rose-50/50 text-rose-600" :
          "border-slate-100 bg-slate-50/50 text-slate-400"
        }`}>
          {status.replace(/_/g, ' ')}
        </Badge>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6"></div>,
    cell: ({ row }) => {
      const po = row.original
      return (
        <div className="flex items-center justify-end gap-2 pr-6">
          <PODownloadButton poId={po.id} className="text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all rounded-lg" />
          {po.grnNumber && <ViewGRNHistoryDialog poId={po.id} poNumber={po.poNumber} />}
          <DeletePODialog poId={po.id} />
        </div>
      )
    },
  },
]
