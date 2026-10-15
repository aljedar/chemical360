"use client"

import React from "react"
import { Printer, Download } from "lucide-react"
import { formatDate } from "@/lib/utils"

export interface ReceiptVoucherData {
  id: string
  receiptNumber: string
  date: Date | string
  amount: number
  reference?: string | null
  paymentMode: string
  bankName?: string | null
  notes?: string | null
  dueDate?: Date | string | null
  chequeStatus?: string | null
  preparedBy?: string | null
  preparedBySignature?: string | null
  approvedBy?: string | null
  approvedBySignature?: string | null
  invoice?: {
    id: string
    invoiceNumber: string
    type?: string | null
    revision?: number | null
    date?: Date | string
    amount: number
    amountPaid: number
    remarks?: string | null
    clientName?: string | null
    clientTrn?: string | null
    clientAddress?: string | null
    clientEmail?: string | null
    clientPhone?: string | null
    jobOrder?: {
      clientPurchaseOrder?: string | null
      jobOrderNumber?: string | null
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

function formatPaymentMode(mode: string): string {
  if (!mode) return "Cheque"
  const upper = mode.toUpperCase()
  if (upper === "BANK_TRANSFER") return "Bank Transfer"
  if (upper === "CHEQUE") return "Cheque"
  if (upper === "CASH") return "Cash"
  if (upper === "PDC") return "PDC"
  if (upper === "ONLINE") return "Online"
  return mode.replace(/_/g, " ")
}

export function ReceiptVoucherView({ receipt, hideActions = false }: ReceiptVoucherViewProps) {
  const invoice = receipt.invoice

  const client = {
    name:
      invoice?.clientName ||
      invoice?.quotation?.enquiry?.client?.name ||
      invoice?.jobOrder?.quotation?.enquiry?.client?.name ||
      (invoice as any)?.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.name ||
      "Total Solution Industries LLC",
    trn:
      invoice?.clientTrn ||
      invoice?.quotation?.enquiry?.client?.trn ||
      invoice?.jobOrder?.quotation?.enquiry?.client?.trn ||
      (invoice as any)?.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.trn ||
      "—",
    address:
      invoice?.clientAddress ||
      invoice?.quotation?.enquiry?.client?.address ||
      invoice?.jobOrder?.quotation?.enquiry?.client?.address ||
      (invoice as any)?.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.address ||
      "—",
    email:
      invoice?.clientEmail ||
      invoice?.quotation?.enquiry?.client?.email ||
      invoice?.jobOrder?.quotation?.enquiry?.client?.email ||
      (invoice as any)?.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.email ||
      "—",
    phone:
      invoice?.clientPhone ||
      invoice?.quotation?.enquiry?.client?.phone ||
      invoice?.jobOrder?.quotation?.enquiry?.client?.phone ||
      (invoice as any)?.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.phone ||
      "—",
  }

  const amount = Number(receipt.amount) || 0
  const amountFormatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  // Document reference, e.g. JSF-TINV-25-03.REV0
  const documentType = invoice?.type === "PROFORMA" ? "Proforma Invoice" : "Tax Invoice"
  const documentRef = invoice
    ? `${invoice.invoiceNumber}${invoice.revision !== undefined && invoice.revision !== null ? `.REV${invoice.revision}` : ""}`
    : "—"

  // Outstanding amount calculation
  const totalInv = invoice?.amount || 0
  const currentPaid = invoice?.amountPaid || 0
  const outstanding = Math.max(0, totalInv - currentPaid)
  const outstandingFormatted = outstanding.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

  // LPO number
  const lpoNumber = invoice?.jobOrder?.clientPurchaseOrder || "—"

  // Customer / Drawee Bank name (the issuing bank on the cheque or transfer)
  const bankName =
    receipt.bankName ||
    (receipt.notes && receipt.notes.toLowerCase().includes("bank") ? receipt.notes : receipt.account?.name || "—")

  // Purpose of payment
  const purposeOfPayment = (receipt as any).purpose || receipt.notes || invoice?.remarks || "100 % upon delivery"

  return (
    <div className="w-full max-w-[820px] mx-auto bg-white font-sans text-black print:max-w-none print:w-full print:m-0 print:p-0 print:[print-color-adjust:exact] print:[-webkit-print-color-adjust:exact]">
      {/* OUTER A4 BORDER CONTAINER WITH FULL-BLEED HEADER AND FOOTER */}
      <div className="border border-black bg-white flex flex-col justify-between min-h-[1050px] shadow-xl print:shadow-none print:border-0 overflow-hidden">
        {/* HEADER FLUSH TO TOP & SIDES */}
        <div className="w-full">
          <img
            src="/recipt-header.png"
            alt="JSF Header"
            className="w-full h-auto object-cover block"
          />
        </div>

        {/* INNER PADDED CONTENT */}
        <div className="p-5 sm:p-7 pt-0 pb-0 flex-1 flex flex-col justify-between">
          <div>
            {/* DOCUMENT TITLE CENTERED IN SPACE BETWEEN HEADER AND TABLES */}
            <div className="py-3.5 flex items-center justify-center">
              <h1 className="text-2xl sm:text-[26px] font-black tracking-wide uppercase text-[#0d474b] text-center m-0 leading-tight font-sans">
                RECEIPT VOUCHER
              </h1>
            </div>

          {/* METADATA TABLES (TWO TABLES SIDE BY SIDE) */}
          <div className="flex flex-row justify-between items-start gap-4 mb-6">
            {/* LEFT TABLE: CUSTOMER DETAILS */}
            <div className="w-[52%]">
              <table className="w-full border-collapse border border-black text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-1/3 bg-[#0a2d2c] text-white font-bold text-center px-2 py-1.5 border border-black">
                      Company Name
                    </td>
                    <td className="w-2/3 bg-[#0a2d2c] text-white font-bold text-center px-2 py-1.5 border border-black truncate">
                      {client.name}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black">
                      TRN N°
                    </td>
                    <td className="bg-white text-black text-center px-2 py-1 border border-black font-mono">
                      {client.trn}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black align-middle">
                      Address
                    </td>
                    <td className="bg-white text-black text-center px-2 py-1 border border-black text-[9.5px] leading-tight">
                      {client.address}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black">
                      E-mail
                    </td>
                    <td className="bg-white text-black text-center px-2 py-1 border border-black truncate">
                      {client.email}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black">
                      Phone Number
                    </td>
                    <td className="bg-white text-black text-center px-2 py-1 border border-black">
                      {client.phone}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* RIGHT TABLE: VOUCHER INFO */}
            <div className="w-[45%]">
              <table className="w-full border-collapse border border-black text-[10.5px]">
                <tbody>
                  <tr>
                    <td className="w-1/2 bg-[#0a2d2c] text-white font-bold text-center px-2 py-1.5 border border-black">
                      Receipt Voucher N°
                    </td>
                    <td className="w-1/2 bg-[#0a2d2c] text-white font-bold text-center px-2 py-1.5 border border-black font-mono tracking-wider">
                      {receipt.receiptNumber}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black">
                      Date of Issue
                    </td>
                    <td className="bg-white text-black text-center px-2 py-1 border border-black font-mono">
                      {formatDate(receipt.date)}
                    </td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black">
                      Invoice N°
                    </td>
                    <td className="bg-white text-black text-center px-2 py-1 border border-black font-mono">
                      {documentRef}
                    </td>
                  </tr>
                  {lpoNumber !== "—" && (
                    <tr>
                      <td className="bg-white text-black font-bold text-center px-2 py-1 border border-black">
                        LPO N°
                      </td>
                      <td className="bg-white text-black text-center px-2 py-1 border border-black font-mono">
                        {lpoNumber}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* MAIN PAYMENT DETAILS & PURPOSE STACKED TABLE */}
          <div className="mb-6">
            <table className="w-full border-collapse border border-black text-[10.5px]">
              <thead>
                <tr>
                  <th
                    colSpan={5}
                    className="bg-[#0a2d2c] text-white font-bold text-center py-1.5 border border-black tracking-wider text-[11px]"
                  >
                    Payment Details
                  </th>
                </tr>
                <tr className="bg-[#1c6665] text-white text-[10px]">
                  <th className="py-1 px-1 border border-black text-center font-bold w-[18%]">
                    Payment Mode
                  </th>
                  <th className="py-1 px-1 border border-black text-center font-bold w-[22%]">
                    Payment Reference N°
                  </th>
                  <th className="py-1 px-1 border border-black text-center font-bold w-[24%]">
                    Bank Name
                  </th>
                  <th className="py-1 px-1 border border-black text-center font-bold w-[20%]">
                    Sum Received (AED)
                  </th>
                  <th className="py-1 px-1 border border-black text-center font-bold w-[16%]">
                    Date
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-white text-center text-[10.5px]">
                  <td className="p-2 border border-black font-normal">
                    {formatPaymentMode(receipt.paymentMode)}
                  </td>
                  <td className="p-2 border border-black font-normal">
                    {receipt.reference || "—"}
                  </td>
                  <td className="p-2 border border-black font-normal uppercase truncate" title={bankName}>
                    {bankName}
                  </td>
                  <td className="p-2 border border-black font-normal">
                    {amountFormatted}
                  </td>
                  <td className="p-2 border border-black font-normal">
                    {formatDate(receipt.dueDate || receipt.date)}
                  </td>
                </tr>

                {/* PURPOSE SECTION */}
                <tr>
                  <th
                    colSpan={5}
                    className="bg-[#0a2d2c] text-white font-bold text-center py-1.5 border border-black tracking-wider text-[11px]"
                  >
                    Purpose
                  </th>
                </tr>
                <tr className="bg-[#1c6665] text-white text-[10px]">
                  <th className="py-1 px-1 border border-black text-center font-bold w-[20%]">
                    Against Document Type
                  </th>
                  <th className="py-1 px-1 border border-black text-center font-bold w-[24%]">
                    Document Reference N°
                  </th>
                  <th colSpan={2} className="py-1 px-1 border border-black text-center font-bold w-[28%]">
                    Purpose of Payment
                  </th>
                  <th className="py-1 px-1 border border-black text-center font-bold w-[28%] whitespace-nowrap">
                    Outstanding Amount (AED)
                  </th>
                </tr>
                <tr className="bg-white text-center text-[10.5px]">
                  <td className="p-2 border border-black font-normal">
                    {documentType}
                  </td>
                  <td className="p-2 border border-black font-normal">
                    {documentRef}
                  </td>
                  <td colSpan={2} className="p-2 border border-black font-normal">
                    {purposeOfPayment}
                  </td>
                  <td className="p-2 border border-black font-normal whitespace-nowrap">
                    {outstandingFormatted}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* REMARKS SECTION */}
          <div className="space-y-1.5 mb-6">
            <div className="flex items-center gap-1.5 text-xs font-bold text-black">
              <span className="inline-block w-2.5 h-2.5 rounded-full border border-black" />
              <span>Remarks:</span>
            </div>
            <div className="border border-black p-3 min-h-[90px] bg-white text-xs italic text-black whitespace-pre-wrap">
              {receipt.notes || ""}
            </div>
          </div>
        </div>

        {/* SIGNATURES TABLE WITH JSF OFFICIAL SEAL OVERLAPPING 'APPROVED BY' */}
        <div className="mb-4">
          <table className="w-full border-collapse border border-black text-[11px]">
            <thead>
              <tr className="bg-[#0a2d2c] text-white">
                <th className="w-1/2 p-1.5 border border-black text-center font-bold">
                  Prepared By
                </th>
                <th className="w-1/2 p-1.5 border border-black text-center font-bold relative">
                  Approved by
                </th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white h-24">
                <td className="p-2 border border-black text-center align-bottom text-[10px] pb-2">
                  {receipt.preparedBySignature ? (
                    <div className="flex flex-col items-center justify-end h-full">
                      <img
                        src={receipt.preparedBySignature}
                        alt="Prepared By Signature"
                        className="h-11 max-w-[140px] object-contain mix-blend-multiply mb-1"
                      />
                      <span className="font-bold text-slate-900 text-[10.5px]">
                        {receipt.preparedBy || "—"}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-end h-full">
                      <span className="font-medium text-slate-500 text-[10.5px]">
                        {receipt.preparedBy || "—"}
                      </span>
                    </div>
                  )}
                </td>
                <td className="p-2 border border-black relative text-center align-middle overflow-visible">
                  <div className="relative w-full h-full flex flex-col items-center justify-center">
                    <img
                      src="/jsf-seal.png"
                      alt="Jedar Steel Factory Seal"
                      className="absolute -top-7 h-28 w-28 object-contain pointer-events-none z-10"
                    />
                    {receipt.approvedBySignature ? (
                      <img
                        src={receipt.approvedBySignature}
                        alt="Approved By Signature"
                        className="h-11 max-w-[140px] object-contain mix-blend-multiply relative z-20 mt-1"
                      />
                    ) : null}
                    <span className="relative z-20 font-bold text-slate-900 text-[10.5px] mt-auto pb-1">
                      {receipt.approvedBy || "Authorized Signatory"}
                    </span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* FOOTER FLUSH TO BOTTOM & SIDES */}
      <div className="w-full mt-3">
        <img
          src="/recipt-footer.png"
          alt="JSF Footer"
          className="w-full h-auto object-cover block"
        />
      </div>
    </div>

      {/* ACTION BAR (PRINT / DOWNLOAD) */}
      {!hideActions && (
        <div className="p-4 flex justify-end gap-3 print:hidden bg-slate-50 border-t border-slate-200 mt-2">
          <button
            onClick={() => window.print()}
            className="rounded-xl bg-slate-800 text-white font-black uppercase text-[10px] tracking-widest gap-2 h-11 px-6 flex items-center hover:bg-slate-700 shadow-md transition-all active:scale-95"
          >
            <Printer className="h-4 w-4" /> Print Voucher
          </button>
          <a
            href={`/dashboard/accounts/payments-received/${receipt.id}/pdf`}
            download={`ReceiptVoucher-${receipt.receiptNumber.replace(/[/\\?%*:|"<>]/g, "-")}.pdf`}
            className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-11 px-6 flex items-center shadow-lg shadow-[#17686F]/20 hover:bg-[#125358] transition-all active:scale-95"
          >
            <Download className="h-4 w-4" /> Download PDF
          </a>
        </div>
      )}
    </div>
  )
}
