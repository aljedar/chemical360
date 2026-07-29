"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Calendar, Eye, Edit3, CheckCircle2, Clock, Wallet } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
/* eslint-disable @typescript-eslint/no-explicit-any */
import { format } from "date-fns"
import { formatDate } from "@/lib/utils"
import { InvoiceStatusDropdown } from "@/components/invoices/invoice-status-dropdown"
import { ReviseProformaDialog } from "@/components/invoices/revise-proforma-dialog"
import { EditTaxInvoiceDialog } from "@/components/invoices/edit-tax-invoice-dialog"

export type InvoiceRow = {
  id: string
  invoiceNumber: string
  type: string
  revision: number
  authorizedBySignature: string | null
  amount: number
  vatAmount: number
  amountPaid: number
  status: string
  issuedAt: Date
  dueDate: Date | null
  jobOrder?: {
    id: string
    jobOrderNumber?: string | null
    quotation?: {
      enquiry: {
        client: {
          name: string
          clientCode?: string | null
        }
      }
    } | null
  } | null
  deliveryOrder?: {
    id: string
    doNumber: string
  } | null
  quotation?: {
    id: string
    quotationNumber?: string | null
    enquiry?: {
      enquiryNumber?: string | null
      client: {
        name: string
        clientCode?: string | null
      }
    } | null
  } | null
}

export const columns: ColumnDef<InvoiceRow>[] = [
  {
    accessorKey: "invoiceNumber",
    header: "Invoice",
    cell: ({ row }) => {
      const inv = row.original
      const displayInvoiceNumber = inv.invoiceNumber.split(' REV')[0].split(' rev')[0]
      return (
        <div className="flex items-center gap-2 py-1 pr-2 min-w-[150px] whitespace-nowrap">
          <div className="h-9 w-9 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-[9px] shadow-md shadow-[#17686F]/20 flex-shrink-0">
            IV
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <Link
                href={`/dashboard/invoices/${inv.id}`}
                className="text-[12px] font-bold text-[#1D3534] tracking-tight leading-none hover:text-[#17686F] transition-colors"
              >
                {displayInvoiceNumber}
              </Link>
              <Link href={`/dashboard/invoices/${inv.id}`} title="View">
                <Eye className="h-3.5 w-3.5 text-slate-400 hover:text-[#17686F] transition-colors cursor-pointer" />
              </Link>
            </div>
            <div className="flex flex-col mt-1">
              <span className="text-[9px] font-bold text-[#17686F] uppercase tracking-wide hover:underline">
                {inv.type === "TAX" ? "TAX INVOICE" : "PROFORMA INVOICE"}
              </span>
              <div className="flex items-center gap-1.5 text-slate-400 font-medium mt-0.5">
                <Calendar className="h-2.5 w-2.5 opacity-60" />
                <span className="text-[9px] whitespace-nowrap">{formatDate(inv.issuedAt)}</span>
              </div>
            </div>
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "amount",
    header: "Value",
    cell: ({ row }) => {
      const inv = row.original
      const currency = (inv as any).currency || "AED"
      const grandTotal = inv.amount // inv.amount already includes VAT
      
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
    id: "client",
    header: "Client",
    cell: ({ row }) => {
      const name = row.original.jobOrder?.quotation?.enquiry?.client?.name || row.original.quotation?.enquiry?.client?.name || "DIRECT CLIENT"
      const clientCode = row.original.jobOrder?.quotation?.enquiry?.client?.clientCode || row.original.quotation?.enquiry?.client?.clientCode || "—"
      return (
        <div className="flex flex-col py-1 min-w-0">
          <span className="font-bold text-[10px] text-[#2D3436] leading-tight truncate max-w-[110px]">{name}</span>
          <span className="text-[8px] font-medium text-slate-400 truncate max-w-[110px]">{clientCode}</span>
        </div>
      )
    },
  },
  {
    id: "references",
    header: "Linked Refs",
    cell: ({ row }) => {
      const inv = row.original
      const doNum = inv.deliveryOrder?.doNumber
      const joNum = inv.jobOrder?.jobOrderNumber
      const qtnNum = inv.quotation?.quotationNumber || inv.quotation?.enquiry?.enquiryNumber

      if (!doNum && !joNum && !qtnNum) {
        return <span className="text-[10px] font-black text-slate-400">—</span>
      }

      return (
        <div className="flex flex-col gap-1 py-1 min-w-[120px]">
          {qtnNum && inv.quotation?.id && (
            <Link href={`/dashboard/quotations/${inv.quotation.id}`} className="flex items-center gap-1.5 group" title="View Quotation">
              <span className="text-[8px] font-black uppercase text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-100 group-hover:bg-emerald-100 group-hover:text-emerald-800 transition-colors">QTN</span>
              <span className="text-[9px] font-bold text-slate-700 truncate group-hover:text-emerald-700 group-hover:underline transition-colors">{qtnNum}</span>
            </Link>
          )}
          {joNum && inv.jobOrder?.id && (
            <Link href={`/dashboard/job-orders/${inv.jobOrder.id}`} className="flex items-center gap-1.5 group" title="View Job Order">
              <span className="text-[8px] font-black uppercase text-slate-400 bg-slate-100 px-1 py-0.5 rounded group-hover:bg-[#17686F]/10 group-hover:text-[#17686F] transition-colors">JO</span>
              <span className="text-[9px] font-bold text-slate-700 truncate group-hover:text-[#17686F] group-hover:underline transition-colors">{joNum}</span>
            </Link>
          )}
          {doNum && inv.deliveryOrder?.id && (
            <Link href={`/dashboard/delivery-orders/${inv.deliveryOrder.id}`} className="flex items-center gap-1.5 group" title="View Delivery Order">
              <span className="text-[8px] font-black uppercase text-amber-500 bg-amber-50 px-1 py-0.5 rounded border border-amber-100 group-hover:bg-amber-100 group-hover:text-amber-700 transition-colors">DO</span>
              <span className="text-[9px] font-bold text-slate-700 truncate group-hover:text-amber-700 group-hover:underline transition-colors">{doNum.split(' REV')[0]}</span>
            </Link>
          )}
        </div>
      )
    },
  },
  {
    id: "revision",
    header: "Revision",
    cell: ({ row }) => {
      const inv = row.original
      const revNumber = inv.revision || 0
      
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
      const inv = row.original
      const isSigned = !!inv.authorizedBySignature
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
      const inv = row.original
      const overdueDate = inv.dueDate ? new Date(inv.dueDate) : null
      const isOverdue = inv.status === "SENT" && overdueDate && overdueDate < new Date()
      
      return (
        <div className="scale-[0.82] origin-left pr-2 flex items-center gap-2">
           <InvoiceStatusDropdown invoiceId={inv.id} currentStatus={inv.status} type={inv.type} />
           {isOverdue && (
             <Badge className="rounded-xl bg-rose-50 text-rose-600 border border-rose-200 font-black uppercase text-[8px] tracking-[0.2em] px-2.5 py-1 animate-pulse">
               Overdue
             </Badge>
           )}
        </div>
      )
    }
  },
  {
    header: "Payment Status",
    cell: ({ row }) => {
      const inv = row.original
      const grandTotal = inv.amount
      const paid = inv.amountPaid || 0
      
      let status = "UNPAID"
      if (paid >= grandTotal && grandTotal > 0) {
        status = "PAID"
      } else if (paid > 0) {
        status = "PARTIAL"
      }

      if (status === "PAID") {
        return (
          <div className="scale-[0.82] origin-left pr-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest text-emerald-600 border-emerald-200 bg-emerald-50">
              <Wallet className="h-3 w-3" />
              Paid
            </div>
          </div>
        )
      } else if (status === "PARTIAL") {
        return (
          <div className="scale-[0.82] origin-left pr-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest text-amber-600 border-amber-200 bg-amber-50">
              <Wallet className="h-3 w-3" />
              Partial
            </div>
          </div>
        )
      }

      return (
        <div className="scale-[0.82] origin-left pr-3">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest text-slate-400 border-slate-200 bg-slate-50 opacity-80 grayscale">
            <Wallet className="h-3 w-3" />
            Unpaid
          </div>
        </div>
      )
    },
  },
  {
    id: "actions",
    header: () => <div className="text-right pr-6">Action</div>,
    cell: ({ row, table }) => {
      const admins = (table.options.meta as any)?.admins || []
      return (
        <div className="flex items-center justify-end pr-6 gap-2">
          {/* View Icon Button */}
          <Link href={`/dashboard/invoices/${row.original.id}`} title="View">
            <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-slate-100 hover:text-[#17686F] text-[#636E72]">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>

          {/* Edit / Revise Icon Button */}
          <EditTaxInvoiceDialog 
            invoice={row.original}
            admins={admins}
            customTrigger={
              <Button size="icon" variant="ghost" className="h-8 w-8 hover:bg-slate-100 hover:text-[#17686F] text-[#636E72]" title={row.original.type === "PROFORMA" ? "Edit Proforma Invoice" : "Edit Tax Invoice"}>
                <Edit3 className="h-4 w-4" />
              </Button>
            }
          />
        </div>
      )
    },
  },
]
