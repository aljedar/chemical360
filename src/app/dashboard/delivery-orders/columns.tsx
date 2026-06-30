"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight, Box } from "lucide-react"

export const columns: ColumnDef<any>[] = [
  {
    accessorKey: "doNumber",
    header: "DO Number",
    cell: ({ row }) => {
      const doNumber = row.getValue("doNumber") as string
      return (
        <Link href={`/dashboard/delivery-orders/${row.original.id}`}>
          <Button variant="link" className="p-0 h-auto font-black text-[#17686F] hover:text-[#008F72] text-[13px] tracking-tight hover:no-underline">
            {doNumber}
          </Button>
        </Link>
      )
    },
  },
  {
    accessorKey: "jobOrder",
    header: "Job Order",
    cell: ({ row }) => {
      const jobOrder = row.original.jobOrder
      return (
        <div className="flex flex-col">
          <span className="font-bold text-slate-700 text-xs tracking-tight">JO-{jobOrder.id.slice(0, 8).toUpperCase()}</span>
          {jobOrder.client && (
            <span className="text-[10px] text-slate-400 font-medium truncate w-[150px]">{jobOrder.client.name}</span>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => {
      const date = row.getValue("date") as string
      if (!date) return null
      return (
        <div className="font-medium text-slate-600 text-[11px] tracking-wide">
          {format(new Date(date), "MMM d, yyyy")}
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      const variants: any = {
        DRAFT: "secondary",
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
    cell: ({ row }) => {
      return (
        <div className="flex justify-end pr-2">
           <Link href={`/dashboard/delivery-orders/${row.original.id}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/10 rounded-full transition-all">
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )
    },
  },
]
