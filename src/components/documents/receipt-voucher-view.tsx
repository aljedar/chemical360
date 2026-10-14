"use client"

import React from "react"
import { Printer, Download } from "lucide-react"
import { numberToWords } from "@/lib/utils/number-to-words"
import { formatDate } from "@/lib/utils"

export interface ReceiptVoucherData {
  id: string
  receiptNumber: string
  date: Date | string
  amount: number
  reference?: string | null
  paymentMode: string
  notes?: string | null
  dueDate?: Date | string | null
  chequeStatus?: string | null
  invoice?: {
    id: string
    invoiceNumber: string
    date?: Date | string
    amount: number
    amountPaid: number
    clientName?: string | null
    clientTrn?: string | null
    clientAddress?: string | null
    clientEmail?: string | null
    clientPhone?: string | null
    jobOrder?: {
      quotation?: {
        enquiry?: {
          client?: {
            name?: string | null
            trn?: string | null
            address?: string | null
            email?: string | null
            phone?: string | null
          } | null
        } | null
      } | null
    } | null
    quotation?: {
      enquiry?: {
        client?: {
          name?: string | null
          trn?: string | null
          address?: string | null
          email?: string | null
          phone?: string | null
        } | null
      } | null
    } | null
  } | null
  account?: {
    id?: string
    name: string
    accountNumber?: string
    subType?: string | null
  } | null
  journalEntry?: {
    id: string
    lines: {
      id: string
      debit: number
      credit: number
      description?: string | null
      account?: {
        name: string
        accountNumber: string
      } | null
    }[]
  } | null
}

interface ReceiptVoucherViewProps {
  receipt: ReceiptVoucherData
  hideActions?: boolean
}

export function ReceiptVoucherView({ receipt, hideActions = false }: ReceiptVoucherViewProps) {
  const client = {
    name:
      receipt.invoice?.clientName ||
      receipt.invoice?.jobOrder?.quotation?.enquiry?.client?.name ||
      receipt.invoice?.quotation?.enquiry?.client?.name ||
      "Valued Customer",
    trn:
      receipt.invoice?.clientTrn ||
      receipt.invoice?.jobOrder?.quotation?.enquiry?.client?.trn ||
      receipt.invoice?.quotation?.enquiry?.client?.trn ||
      "—",
    address:
      receipt.invoice?.clientAddress ||
      receipt.invoice?.jobOrder?.quotation?.enquiry?.client?.address ||
      receipt.invoice?.quotation?.enquiry?.client?.address ||
      "—",
    email:
      receipt.invoice?.clientEmail ||
      receipt.invoice?.jobOrder?.quotation?.enquiry?.client?.email ||
      receipt.invoice?.quotation?.enquiry?.client?.email ||
      "—",
    phone:
      receipt.invoice?.clientPhone ||
      receipt.invoice?.jobOrder?.quotation?.enquiry?.client?.phone ||
      receipt.invoice?.quotation?.enquiry?.client?.phone ||
      "—",
  }

  const amount = Number(receipt.amount) || 0
  const words = numberToWords(amount)
  const amountInWords = words.endsWith("Only") ? words : `${words} Only`

  const prevPaid = receipt.invoice
    ? Math.max(0, (receipt.invoice.amountPaid || 0) - amount)
    : 0
  const invoiceTotal = receipt.invoice?.amount || 0
  const balanceDue = receipt.invoice
    ? Math.max(0, invoiceTotal - (receipt.invoice.amountPaid || 0))
    : 0

  return (
    <div className="bg-white shadow-2xl rounded-[2.5rem] max-w-4xl mx-auto border border-slate-200 font-sans text-slate-900 overflow-hidden print:shadow-none print:border-0 print:p-0 print:m-0 print:rounded-none">
      {/* BRANDED HEADER BANNER */}
      <div className="w-full">
        <img
          src="/tax-header.png"
          alt="Jedar Steel Factory Header"
          className="w-full h-auto object-cover"
        />
      </div>

      <div className="px-10 pt-4 pb-8 space-y-6">
        {/* DOCUMENT TITLE & BADGE */}
        <div className="flex items-center justify-between border-b-2 border-[#17686F] pb-3">
          <div>
            <h1 className="text-2xl font-black tracking-wider uppercase text-[#07292A]">
              RECEIPT VOUCHER
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
              Official Customer Receipt // ARC Finance
            </p>
          </div>
          <div className="text-right">
            <span className="font-mono text-xl font-black text-[#17686F]">
              {receipt.receiptNumber}
            </span>
            <div className="text-[11px] font-bold text-slate-500">
              Date: <span className="text-slate-800">{formatDate(receipt.date)}</span>
            </div>
          </div>
        </div>

        {/* METADATA TABLES */}
        <div className="grid grid-cols-2 gap-4">
          {/* LEFT TABLE: RECEIVED FROM */}
          <table className="w-full border-collapse border border-black text-[11px]">
            <tbody>
              <tr>
                <td className="w-1/3 bg-[#17686F] text-white font-bold text-center p-1.5 border border-black">
                  Received From
                </td>
                <td className="w-2/3 bg-[#17686F] text-white font-black text-center p-1.5 border border-black truncate">
                  {client.name}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  TRN N°
                </td>
                <td className="bg-white text-black text-center p-1 border border-black font-mono">
                  {client.trn}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  Address
                </td>
                <td className="bg-white text-black text-center p-1 border border-black text-[10px] leading-tight">
                  {client.address}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  E-mail
                </td>
                <td className="bg-white text-black text-center p-1 border border-black truncate">
                  {client.email}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  Phone
                </td>
                <td className="bg-white text-black text-center p-1 border border-black">
                  {client.phone}
                </td>
              </tr>
            </tbody>
          </table>

          {/* RIGHT TABLE: PAYMENT DETAILS */}
          <table className="w-full border-collapse border border-black text-[11px]">
            <tbody>
              <tr>
                <td className="w-1/3 bg-[#07292A] text-white font-bold text-center p-1.5 border border-black">
                  Payment Mode
                </td>
                <td className="w-2/3 bg-[#07292A] text-emerald-300 font-black text-center p-1.5 border border-black uppercase tracking-wider">
                  {receipt.paymentMode.replace(/_/g, " ")}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  Reference / Cheque #
                </td>
                <td className="bg-white text-black text-center p-1 border border-black font-mono font-bold">
                  {receipt.reference || "—"}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  Cheque Due Date
                </td>
                <td className="bg-white text-black text-center p-1 border border-black font-mono">
                  {receipt.dueDate ? formatDate(receipt.dueDate) : "—"}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  Deposit Account
                </td>
                <td className="bg-white text-black text-center p-1 border border-black font-semibold truncate">
                  {receipt.account?.name || "Cash / Bank"}
                  {receipt.account?.accountNumber ? ` (${receipt.account.accountNumber})` : ""}
                </td>
              </tr>
              <tr>
                <td className="bg-white text-black font-bold text-center p-1 border border-black">
                  Cheque Status
                </td>
                <td className="bg-white text-black text-center p-1 border border-black font-semibold uppercase text-[10px]">
                  {receipt.chequeStatus || "COMPLETED"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* AMOUNT HIGHLIGHT BANNER */}
        <div className="bg-slate-50 border-2 border-[#17686F] rounded-2xl p-4 shadow-inner">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2 mb-2">
            <span className="text-[11px] font-black uppercase tracking-widest text-[#17686F]">
              Total Amount Received
            </span>
            <span className="font-mono text-2xl font-black text-[#07292A]">
              AED {amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>
          <div className="text-[12px] font-bold text-slate-700 italic">
            <span className="font-semibold text-slate-400 not-italic mr-2 text-[10px] uppercase tracking-wider">
              Amount in words:
            </span>
            {amountInWords}
          </div>
        </div>

        {/* INVOICE SETTLEMENT ALLOCATION TABLE */}
        {receipt.invoice ? (
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-wider text-[#17686F] mb-2">
              Invoice Settlement Details
            </h3>
            <table className="w-full border-collapse border border-black text-[11px]">
              <thead>
                <tr className="bg-[#17686F] text-white">
                  <th className="p-1.5 border border-black text-center font-bold">Invoice #</th>
                  <th className="p-1.5 border border-black text-center font-bold">Invoice Date</th>
                  <th className="p-1.5 border border-black text-right font-bold">Total Invoice (AED)</th>
                  <th className="p-1.5 border border-black text-right font-bold">Previously Paid</th>
                  <th className="p-1.5 border border-black text-right font-bold bg-[#07292A] text-emerald-300">
                    Received in This Voucher
                  </th>
                  <th className="p-1.5 border border-black text-right font-bold">Remaining Balance</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white">
                  <td className="p-2 border border-black text-center font-mono font-bold text-[#17686F]">
                    {receipt.invoice.invoiceNumber}
                  </td>
                  <td className="p-2 border border-black text-center font-mono">
                    {receipt.invoice.date ? formatDate(receipt.invoice.date) : "—"}
                  </td>
                  <td className="p-2 border border-black text-right font-mono font-bold">
                    {invoiceTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 border border-black text-right font-mono text-slate-600">
                    {prevPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 border border-black text-right font-mono font-black text-emerald-700 bg-emerald-50/50">
                    {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="p-2 border border-black text-right font-mono font-bold text-slate-700">
                    {balanceDue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : null}

        {/* LEDGER SPLITUP BREAKDOWN (IF AVAILABLE) */}
        {receipt.journalEntry?.lines && receipt.journalEntry.lines.length > 0 && (
          <div>
            <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
              Double-Entry Accounting Reference ({receipt.journalEntry.id ? `JN-${receipt.journalEntry.id.slice(0, 8)}` : "POSTED"})
            </h3>
            <table className="w-full border-collapse border border-slate-200 text-[10px] text-slate-600">
              <thead>
                <tr className="bg-slate-100 font-bold">
                  <th className="p-1 border border-slate-200 text-left">Account</th>
                  <th className="p-1 border border-slate-200 text-right w-24">Debit (AED)</th>
                  <th className="p-1 border border-slate-200 text-right w-24">Credit (AED)</th>
                </tr>
              </thead>
              <tbody>
                {receipt.journalEntry.lines.map((l, idx) => (
                  <tr key={l.id || idx}>
                    <td className="p-1 border border-slate-200 truncate font-medium">
                      {l.account?.name || "Ledger Account"}
                      {l.account?.accountNumber ? ` (${l.account.accountNumber})` : ""}
                    </td>
                    <td className="p-1 border border-slate-200 text-right font-mono font-semibold text-sky-700">
                      {l.debit > 0 ? l.debit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                    </td>
                    <td className="p-1 border border-slate-200 text-right font-mono font-semibold text-emerald-700">
                      {l.credit > 0 ? l.credit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REMARKS */}
        {receipt.notes && (
          <div className="border border-black p-3 bg-white text-[11px]">
            <span className="font-bold text-slate-500 uppercase tracking-widest text-[9px] block mb-1">
              Remarks / Notes:
            </span>
            <p className="italic text-slate-800 whitespace-pre-wrap">{receipt.notes}</p>
          </div>
        )}

        {/* SIGNATURES WITH OFFICIAL COMPANY SEAL */}
        <div className="mt-8 mb-2">
          <div className="grid grid-cols-3 border border-black text-[10px] bg-white relative">
            {/* Center Seal */}
            <img
              src="/jsf-seal.png"
              alt="Company Seal"
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-40 w-40 object-contain pointer-events-none z-20 contrast-[1.4] brightness-[0.7] saturate-[1.4] opacity-80"
            />

            {/* Prepared By */}
            <div className="border-r border-black flex flex-col">
              <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
                Prepared By
              </div>
              <div className="p-3 h-20 flex flex-col justify-end items-center relative z-10">
                <span className="text-[9px] font-bold text-slate-700">Accounts Department</span>
                <span className="text-[8px] text-slate-400">Jedar Steel Factory</span>
              </div>
            </div>

            {/* Verified & Approved */}
            <div className="border-r border-black flex flex-col">
              <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
                Finance / Manager Approval
              </div>
              <div className="p-3 h-20 flex flex-col justify-end items-center relative z-10">
                <span className="text-[9px] font-bold text-slate-700">Authorized Signatory</span>
                <span className="text-[8px] text-slate-400">ARC Finance Control</span>
              </div>
            </div>

            {/* Received By (Customer) */}
            <div className="flex flex-col">
              <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
                Customer Signature & Stamp
              </div>
              <div className="p-3 h-20 flex flex-col justify-end items-center relative z-10">
                <span className="text-[8px] text-slate-400">Receiver's Acknowledgement</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BRANDED FOOTER BANNER */}
      <div className="w-full border-t border-slate-200">
        <img
          src="/tax-footer.png"
          alt="Jedar Steel Factory Footer"
          className="w-full h-auto object-cover"
        />
      </div>

      {/* ACTION BAR (PRINT / DOWNLOAD) */}
      {!hideActions && (
        <div className="p-6 flex justify-end gap-3 print:hidden bg-slate-50 border-t border-slate-100">
          <button
            onClick={() => window.print()}
            className="rounded-xl bg-slate-800 text-white font-black uppercase text-[10px] tracking-widest gap-2 h-11 px-6 flex items-center hover:bg-slate-700 shadow-md transition-all active:scale-95"
          >
            <Printer className="h-4 w-4" /> Print Voucher
          </button>
          <a
            href={`/dashboard/accounts/payments-received/${receipt.id}/pdf`}
            download
            className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-11 px-6 flex items-center shadow-lg shadow-[#17686F]/20 hover:bg-[#125358] transition-all active:scale-95"
          >
            <Download className="h-4 w-4" /> Download PDF
          </a>
        </div>
      )}
    </div>
  )
}
