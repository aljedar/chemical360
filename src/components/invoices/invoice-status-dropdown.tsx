"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { updateInvoiceStatus } from "@/app/actions/invoice"
import { toast } from "sonner"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown } from "lucide-react"

export function InvoiceStatusDropdown({ invoiceId, currentStatus, type }: { invoiceId: string, currentStatus: string, type: string }) {
  const [status, setStatus] = useState(currentStatus)
  const [loading, setLoading] = useState(false)

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === status) return
    setLoading(true)
    try {
      await updateInvoiceStatus(invoiceId, newStatus)
      setStatus(newStatus)
      toast.success(`Status updated to ${newStatus}`)
    } catch (error: any) {
      toast.error(error.message || "Failed to update status")
    } finally {
      setLoading(false)
    }
  }

  // PROFORMA invoices can toggle between NOT SIGNED, PENDING, and APPROVED manually via this dropdown
  const isEditable = type === "PROFORMA" && (status === "PENDING" || status === "APPROVED" || status === "DRAFT" || status === "NOT SIGNED" || status === "SUPERSEDED")

  const badgeProps = {
    className: `rounded-xl px-4 py-1.5 font-black uppercase text-[9px] tracking-widest border border-current/10 transition-all ${
      status === "PAID" || status === "APPROVED" ? "bg-emerald-50/80 text-emerald-600 shadow-sm shadow-emerald-100" :
      status === "PENDING" ? "bg-amber-50 text-amber-600 shadow-sm shadow-amber-100" :
      status === "SENT" ? "bg-[#17686F]/10 text-[#17686F] shadow-sm shadow-[#17686F]/5" :
      status === "DRAFT" || status === "NOT SIGNED" ? "bg-slate-50 text-slate-500" :
      status === "SUPERSEDED" ? "bg-slate-50 text-slate-400" :
      "bg-slate-50 text-slate-400"
    }`
  }

  if (!isEditable) {
    return <Badge {...badgeProps}>{status}</Badge>
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={loading}>
        <button type="button" className="focus:outline-none flex items-center gap-1.5 active:scale-95 transition-transform" onClick={(e) => e.stopPropagation()}>
          <Badge {...badgeProps} className={`${badgeProps.className} flex items-center gap-1.5 hover:opacity-80`}>
            {status}
            <ChevronDown className="h-3 w-3 opacity-50" />
          </Badge>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40 rounded-xl p-2 font-bold uppercase tracking-widest text-[10px]" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem 
          onSelect={() => handleStatusChange("NOT SIGNED")}
          className="text-slate-500 focus:bg-slate-50 focus:text-slate-700 py-2 cursor-pointer"
        >
          NOT SIGNED
        </DropdownMenuItem>
        <DropdownMenuItem 
          onSelect={() => handleStatusChange("PENDING")}
          className="text-amber-600 focus:bg-amber-50 focus:text-amber-700 py-2 cursor-pointer"
        >
          PENDING
        </DropdownMenuItem>
        <DropdownMenuItem 
          onSelect={() => handleStatusChange("APPROVED")}
          className="text-emerald-600 focus:bg-emerald-50 focus:text-emerald-700 py-2 cursor-pointer"
        >
          APPROVED
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
