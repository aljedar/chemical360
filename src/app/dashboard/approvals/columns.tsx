"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { Check, X } from "lucide-react"
import { useRouter } from "next/navigation"

export type ApprovalRequest = {
  id: string
  entityType: string
  entityId: string
  requestedBy: string
  status: string
  createdAt: Date
}

export const columns: ColumnDef<ApprovalRequest>[] = [
  {
    accessorKey: "entityType",
    header: "Document Type",
    cell: ({ row }) => <div className="font-medium">{row.getValue("entityType")}</div>,
  },
  {
    accessorKey: "entityId",
    header: "Reference ID",
    cell: ({ row }) => <div className="text-sm font-mono text-gray-500">{row.getValue("entityId")}</div>,
  },
  {
    accessorKey: "requestedBy",
    header: "Requested By",
  },
  {
    accessorKey: "createdAt",
    header: "Date Requested",
    cell: ({ row }) => format(row.getValue("createdAt"), "dd MMM yyyy HH:mm"),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <Badge variant={status === "APPROVED" ? "success" : status === "REJECTED" ? "destructive" : "secondary"}>
          {status}
        </Badge>
      )
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const req = row.original
      if (req.status !== "PENDING") return null

      return (
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8" onClick={() => window.location.href = `/dashboard/quotations/${req.entityId}`}>
            View Doc
          </Button>
        </div>
      )
    },
  },
]
