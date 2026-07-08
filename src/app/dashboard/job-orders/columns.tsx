"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { User, Calendar, Eye, Edit3, Truck } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"

export type JobOrderRow = {
  id: string
  jobOrderNumber: string | null
  status: string
  startDate: Date | null
  assignedTo: string | null
  quotation: {
    id: string
    quotationNumber: string | null
    enquiry: {
      enquiryNumber: string
      description?: string | null
      client: {
        name: string
      }
    } | null
  } | null
  client: {
    id: string
    name: string
    clientCode: string
    country: string | null
  } | null
  operations: string | null
  items: any[]
  boqItems: {
    inStock: boolean
  }[]
}

export const columns: ColumnDef<JobOrderRow>[] = [
  {
    accessorKey: "id",
    header: "Job Order",
    cell: ({ row }) => {
      const jo = row.original
      return (
        <div className="flex items-center gap-3 py-1 pr-4 min-w-[200px] whitespace-nowrap group">
          <div className="h-9 w-9 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[9px] shadow-md shadow-[#17686F]/20 group-hover:scale-110 transition-transform flex-shrink-0">
            JO
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/dashboard/job-orders/${jo.id}`}
                className="text-[12px] font-bold text-[#1D3534] tracking-tight hover:text-[#17686F] transition-colors leading-none"
              >
                {jo.jobOrderNumber || `JO-${jo.id.slice(0, 8).toUpperCase()}`}
              </Link>
              <Link href={`/dashboard/job-orders/${jo.id}`} title="View">
                <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
              <Link href={`/dashboard/job-orders/${jo.id}`} title="Edit">
                <Edit3 className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
            </div>
            <div className="flex flex-col mt-1.5">
              {jo.quotation ? (
                <Link 
                  href={`/dashboard/quotations/${jo.quotation.id}`}
                  className="text-[9px] font-bold text-[#17686F] uppercase tracking-wide hover:underline"
                >
                  {jo.quotation.quotationNumber || `QUT-${jo.quotation.id.slice(0, 8).toUpperCase()}`}
                  <span className="opacity-60 ml-1">({jo.quotation.enquiry?.enquiryNumber || 'DIRECT QUOTE'})</span>
                </Link>
              ) : (
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">DIRECT ORDER</span>
              )}
            </div>
          </div>
        </div>
      )
    },
  },
  {
    id: "clientName",
    header: "Client",
    cell: ({ row }) => {
      const name = row.original.quotation?.enquiry?.client?.name || row.original.client?.name || "Unknown Client"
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
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <Badge className={`rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest border border-current/10 transition-all ${
          status === "NEW" ? "bg-indigo-50/80 text-indigo-600 shadow-sm shadow-indigo-100" :
          status === "IN_PROGRESS" ? "bg-amber-50/80 text-amber-600 shadow-sm shadow-amber-100" :
          status === "COMPLETED" ? "bg-emerald-50/80 text-emerald-600 shadow-sm shadow-emerald-100" :
          status === "PARTIAL DELIVERY" ? "bg-orange-50/80 text-orange-600 shadow-sm shadow-orange-100 border-orange-200/50" :
          status === "DELIVERED" ? "bg-emerald-600 text-white shadow-sm shadow-emerald-200 border-emerald-600" :
          "bg-slate-50 text-slate-500"
        }`}>
          {status.replace('_', ' ')}
        </Badge>
      )
    },
  },
  {
    accessorKey: "operations",
    header: "Progress",
    cell: ({ row }) => {
      const opsStr = row.original.operations || "[]"
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let ops: any[] = []
      try {
        ops = JSON.parse(opsStr)
      } catch (e) {
        console.error(e)
      }
      const joStatus = row.original.status
      // Terminal statuses → always 100% even if checkpoints weren't ticked individually
      const percentage = ["COMPLETED", "DELIVERED"].includes(joStatus)
        ? 100
        : (ops.length > 0 ? Math.round((ops.filter(o => o.status === "DONE").length / ops.length) * 100) : 0)
      
      return (
        <div className="flex flex-col gap-2 max-w-[140px] py-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-[#636E72] uppercase tracking-widest">
            <span>Checkpoints</span>
            <span className="text-[#17686F]">{percentage}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
            <div 
              className="h-full bg-[#17686F] transition-all duration-1000" 
              style={{ width: `${percentage}%` }} 
            />
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "startDate",
    header: "Date",
    cell: ({ row }) => {
      const date = row.original.startDate
      return (
        <div className="flex items-center gap-2 text-[#636E72] font-medium py-1">
          <Calendar className="h-3.5 w-3.5 opacity-40 shrink-0" />
          <span className="text-[12px]">{date ? format(new Date(date), 'MMM d, yyyy') : "Queue"}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "assignedTo",
    header: "Assigned To",
    cell: ({ row }) => {
      const assigned = row.getValue("assignedTo") as string | null
      return (
        <div className="flex items-center gap-2 text-[#636E72] font-medium py-1 min-w-[120px]">
          {assigned ? (
            <>
              <div className="h-6 w-6 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                <User className="h-3 w-3 text-[#17686F]" />
              </div>
              <span className="text-[12px] font-bold text-slate-700 truncate">{assigned}</span>
            </>
          ) : (
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unassigned</span>
          )}
        </div>
      )
    }
  },
  {
    id: "dispatch",
    header: "Dispatch",
    cell: ({ row }) => {
      const items = row.original.items || []
      
      let totalRequired = 0
      let totalDelivered = 0

      items.forEach((item: any) => {
        totalRequired += item.quantity || 0
        const delivered = (item.deliveryItems || []).reduce((sum: number, di: any) => sum + (di.qtyDelivered || 0), 0)
        totalDelivered += delivered
      })

      const percentage = totalRequired > 0 ? Math.round((totalDelivered / totalRequired) * 100) : 0

      if (totalRequired === 0) return null

      return (
        <div className="flex flex-col gap-2 max-w-[140px] py-1">
          <div className="flex items-center justify-between text-[10px] font-bold text-[#636E72] uppercase tracking-widest">
            <span className="flex items-center gap-1.5"><Truck className="h-3 w-3 text-[#17686F]" /> Dispatch</span>
            <span className="text-[#17686F]">{percentage}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
            <div 
              className="h-full bg-emerald-500 transition-all duration-1000" 
              style={{ width: `${percentage}%` }} 
            />
          </div>
        </div>
      )
    }
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6"></div>,
    cell: ({ row }) => {
      const jo = row.original
      return (
        <div className="flex items-center justify-end gap-2 pr-6">
          <Link href={`/dashboard/job-orders/${jo.id}`}>
            <Button 
              variant="outline"
              size="sm" 
              className="h-10 px-4 rounded-xl border-slate-200 text-[#17686F] font-bold hover:bg-[#17686F]/5 transition-all text-[10px] uppercase tracking-widest shadow-none"
            >
               Edit
            </Button>
          </Link>
          <Link href={`/dashboard/job-orders/${jo.id}`}>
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
