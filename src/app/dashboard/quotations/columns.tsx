"use client"

/* eslint-disable @typescript-eslint/no-explicit-any */
import { ColumnDef } from "@tanstack/react-table"
import { Calendar, Edit3, Eye, FileText } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { StatusChangeBadge } from "@/components/quotations/status-change-button"
import { FinalStatusBadge } from "@/components/quotations/final-status-badge"
import { ClientResponseBadge } from "@/components/quotations/client-response-badge"
import { JobOrderButton } from "@/components/quotations/job-order-button"
import { DeleteQuotationButton } from "@/components/quotations/delete-quotation-button"

type QuotationRow = {
  id: string
  quotationNumber: string | null
  version: number
  status: string
  enquiryId: string
  sentAt: Date | null
  finalStatus: string
  clientResponse: string | null
  createdAt: Date
  currency?: string | null
  vatRate?: number | null
  jobOrders: { id: string, jobOrderNumber?: string | null }[]
  enquiry: {
    enquiryNumber: string
    description?: string | null
    client: {
      name: string
      email: string | null
      clientCode: string | null
    }
  }
  quotationItems: {
    qty: number
    unitPrice: number
  }[]
}

export const columns: ColumnDef<QuotationRow>[] = [
  {
    accessorKey: "enquiry.enquiryNumber",
    header: "Quotation",
    cell: ({ row }) => {
      const q = row.original
      const quotationNumber = q.quotationNumber || `QUT-${q.id.slice(0, 8).toUpperCase()}`
      const displayQuotationNumber = quotationNumber.split(" // REV")[0].split(" REV")[0]
      return (
        <div className="flex items-center gap-2 py-1 pr-2 min-w-[150px] whitespace-nowrap">
          {/* QUT icon */}
          <div className="h-9 w-9 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[9px] shadow-md shadow-[#17686F]/20 flex-shrink-0">
            QUT
          </div>
          <div className="flex flex-col">
            {/* Clickable quotation name + action icons */}
            <div className="flex items-center gap-1.5">
              <Link
                href={`/dashboard/quotations/${q.id}`}
                className="text-[12px] font-bold text-[#1D3534] tracking-tight leading-none hover:text-[#17686F] transition-colors"
              >
                {displayQuotationNumber}
              </Link>
              <Link href={`/dashboard/quotations/${q.id}`} title="View">
                <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
              <Link href={`/dashboard/quotations/new?enquiryId=${q.enquiryId}&version=${q.version + 1}&baseQuotationId=${q.id}`} title="Edit / Revise">
                <Edit3 className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
              <DeleteQuotationButton id={q.id} quotationNumber={displayQuotationNumber} />
            </div>
            {/* Enquiry ref link */}
            <div className="flex flex-col mt-1">
              <Link
                href={`/dashboard/enquiries/${q.enquiryId}`}
                className="text-[9px] font-bold text-[#17686F] uppercase tracking-wide hover:underline"
              >
                {q.enquiry.description === "Auto-generated for Direct Quotation" ? "DIRECT QUOTE" : q.enquiry.enquiryNumber}
              </Link>
              {/* Added: Date with icon here */}
              <div className="flex items-center gap-1.5 text-slate-400 font-medium mt-0.5">
                <Calendar className="h-2.5 w-2.5 opacity-60" />
                <span className="text-[9px] whitespace-nowrap">{format(new Date(q.createdAt), 'MMM d, yyyy')}</span>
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
      const q = row.original
      const currency = q.currency || "AED"
      const vatRate = q.vatRate !== undefined && q.vatRate !== null ? q.vatRate : 5.0
      const totalItems = q.quotationItems.reduce((acc: number, item: any) => acc + (item.qty * item.unitPrice), 0)
      const grandTotal = totalItems * (1 + vatRate / 100)
      return (
        <div className="flex flex-col py-1 whitespace-nowrap">
          <span className="text-[9px] font-black text-[#17686F] opacity-60">{currency}</span>
          <span className="text-[11px] font-black text-[#17686F]">
            {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "enquiry.client.name",
    header: "Client",
    cell: ({ row }) => {
      const client = row.original.enquiry.client
      return (
        <div className="flex flex-col py-1 min-w-0">
          <span className="font-bold text-[10px] text-[#2D3436] leading-tight truncate max-w-[110px]">{client.name}</span>
          <span className="text-[8px] font-medium text-slate-400 truncate max-w-[110px]">{client.clientCode || "—"}</span>
        </div>
      )
    },
  },
  {
    id: "revision",
    header: "Revision",
    cell: ({ row }) => {
      const q = row.original
      const revNumber = Math.max(0, q.version - 1)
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
      const q = row.original
      return (
        <div className="scale-[0.82] origin-left pr-2">
          <StatusChangeBadge currentStatus={q.status} />
        </div>
      )
    },
  },
  {
    header: "Status",
    cell: ({ row }) => {
      const q = row.original
      return (
        <div className="scale-[0.82] origin-left pr-2">
          <FinalStatusBadge 
            quotationId={q.id} 
            currentStatus={q.finalStatus} 
            isEditable={q.status === 'APPROVED'}
          />
        </div>
      )
    },
  },
  {
    header: "Client Response",
    cell: ({ row }) => {
      const q = row.original
      return (
        <div className="scale-[0.82] origin-left pr-3">
          <ClientResponseBadge 
            quotationId={q.id} 
            currentResponse={q.clientResponse} 
            isEditable={q.finalStatus === 'SENT' || q.finalStatus === 'WON'}
          />
        </div>
      )
    },
  },
  {
    id: "jobOrder",
    header: "Production",
    cell: ({ row }) => {
      const q = row.original
      const jobOrder = q.jobOrders && q.jobOrders.length > 0 ? q.jobOrders[0] : null;
      return (
        <div className="scale-[0.82] origin-left pr-4">
          <JobOrderButton 
            quotationId={q.id} 
            jobOrder={jobOrder} 
            isClientApproved={q.clientResponse === "APPROVED"} 
          />
        </div>
      )
    },
  },
]
