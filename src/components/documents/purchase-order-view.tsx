/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { numberToWords } from "@/lib/utils/number-to-words"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { Printer } from "lucide-react"

interface PurchaseOrderViewProps {
  po: any
}

export function PurchaseOrderView({ po }: PurchaseOrderViewProps) {
  const supplier = po.supplier
  const items = po.items || []

  const subtotal = items.reduce((sum: number, item: any) => sum + ((item.quantity || 0) * (item.unitPrice || 0)), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  const dateIssued = po.createdAt ? new Date(po.createdAt).toLocaleDateString("en-GB") : new Date().toLocaleDateString("en-GB")
  const rev = `REV${po.revision || 0}`

  return (
    <div className="bg-white max-w-4xl mx-auto font-sans text-black overflow-hidden print-document print:shadow-none print:border-0 print:p-0 relative">
      {/* BRANDED HEADER IMAGE */}
      <div className="w-full">
        <img src="/po-header.png" alt="Jedar Steel Factory PO Header" className="w-full h-auto object-cover" />
      </div>

      <div className="px-12 py-8 space-y-6">
        {/* HEADER SECTION */}
        <div className="grid grid-cols-2 gap-4">
          {/* LEFT SUPPLIER INFO */}
          <div>
            <table className="w-full border-collapse border border-black text-center text-[10px] font-bold">
              <tbody>
                <tr>
                  <td className="w-[30%] bg-[#07292A] text-white p-1 border border-black">Vendor</td>
                  <td className="w-[70%] bg-[#07292A] text-white p-1 border border-black leading-tight">{supplier?.name || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">TRN N°</td>
                  <td className="bg-white text-black p-1 border border-black">{supplier?.trn || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Address</td>
                  <td className="bg-white text-black p-1 border border-black leading-tight">{supplier?.address || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">E-mail</td>
                  <td className="bg-white text-black p-1 border border-black">{supplier?.email || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Phone Number</td>
                  <td className="bg-white text-black p-1 border border-black">{supplier?.phone || "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* RIGHT META TABLE */}
          <div>
            <table className="w-full border-collapse border border-black text-center text-[10px] font-bold">
              <tbody>
                <tr>
                  <td className="w-[40%] bg-[#07292A] text-white p-1 border border-black">LPO N°</td>
                  <td className="w-[40%] bg-[#07292A] text-white p-1 border border-black">{po.poNumber}</td>
                  <td className="w-[20%] bg-[#07292A] text-white p-1 border border-black">{rev}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Date of Issue</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{dateIssued}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Job Order N°</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{po.jobOrderId ? `JO-${po.jobOrderId.slice(0, 6).toUpperCase()}` : "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Payment Terms</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{po.paymentTerms || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Delivery Terms</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{po.deliveryTerms || "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div>
          <table className="w-full border-collapse border border-black text-[10px] text-center">
            <thead>
              <tr className="bg-[#17686F] text-white font-bold">
                <th className="p-1 border border-black w-12">Item N°</th>
                <th className="p-1 border border-black text-left">Item Description</th>
                <th className="p-1 border border-black w-14">Unit</th>
                <th className="p-1 border border-black w-24">Unit Price (AED)</th>
                <th className="p-1 border border-black w-20">Quantity</th>
                <th className="p-1 border border-black w-28">Amount (AED)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, idx: number) => (
                <tr key={idx} className="bg-white text-black font-normal">
                  <td className="p-1 border border-black">{idx + 1}</td>
                  <td className="p-1 border border-black text-left leading-tight">
                    {item.itemMaster?.description || item.description}
                  </td>
                  <td className="p-1 border border-black">{item.itemMaster?.unit || item.unit || "PCS"}</td>
                  <td className="p-1 border border-black">{item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black">{item.quantity.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black">{(item.unitPrice * item.quantity).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
              {/* SUMMARY ROWS */}
              <tr className="font-bold">
                <td colSpan={4} className="bg-[#17686F] text-white p-1 border border-black text-right pr-4">Subtotal Before Tax</td>
                <td colSpan={2} className="p-1 border border-black text-right pr-4">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="font-bold">
                <td colSpan={4} className="bg-[#17686F] text-white p-1 border border-black text-right pr-4">Tax (VAT 5%)</td>
                <td colSpan={2} className="p-1 border border-black text-right pr-4">{vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="font-bold">
                <td colSpan={4} className="bg-[#17686F] text-white p-1 border border-black text-right pr-4">Total Amount After Tax</td>
                <td colSpan={2} className="p-1 border border-black text-right pr-4">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr className="bg-[#07292A] text-white font-bold">
                <td colSpan={6} className="p-0 border border-black">
                  <div className="flex w-full">
                    <div style={{ width: "30%" }} className="border-r border-white p-1 flex items-center justify-center">Total in Words</div>
                    <div style={{ width: "70%" }} className="p-1 flex items-center justify-center text-center">{totalInWords}</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* TERMS AND CONDITIONS */}
        <div className="space-y-2">
          <h3 className="text-[11px] font-black tracking-wider text-black uppercase text-center">TERMS AND CONDITIONS</h3>
          <ul className="text-[9px] text-slate-800 space-y-1 pl-1 list-none font-normal leading-relaxed">
            {po.paymentTerms ? (
              <li><span className="font-bold">o Payment Terms: </span>{po.paymentTerms}</li>
            ) : null}
            {po.deliveryTerms ? (
              <li><span className="font-bold">o Delivery Terms: </span>{po.deliveryTerms}</li>
            ) : null}
            {po.leadTime ? (
              <li><span className="font-bold">o Lead Time: </span>{po.leadTime}</li>
            ) : null}
          </ul>
        </div>

        {/* Remarks Box */}
        {po.remarks ? (
          <div className="space-y-1.5">
            <span className="text-[10px] font-black tracking-wider text-black uppercase block">REMARKS</span>
            <div className="border border-black p-2.5 text-[9px] text-slate-800 leading-tight space-y-1 bg-slate-50/50 font-normal">
              {po.remarks.split('\n').map((rmk: string, i: number) => (
                <div key={i} className="flex gap-2">
                  <span>-</span>
                  <span>{rmk.trim()}</span>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Signatures */}
        <div className="grid grid-cols-2 border border-black text-[10px]">
          {/* Authorized Signatory */}
          <div className="border-r border-black flex flex-col">
            <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
              Authorized Signatory
            </div>
            <div className="flex items-center gap-3 p-2 h-14">
              {po.preparedBySignature ? (
                <img src={po.preparedBySignature} alt="Authorized Signature" className="h-10 w-16 object-contain" />
              ) : null}
              {po.preparedBy ? (
                <div className="flex flex-col justify-center leading-none">
                  <span className="font-bold text-[8.5px]">Digitally signed by {po.preparedBy}</span>
                  <span className="text-[7.5px] text-slate-400 mt-1">Date: {formatSignatureDate(po.createdAt)}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Supplier Acknowledgement */}
          <div className="flex flex-col">
            <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
              Supplier Acknowledgement
            </div>
            <div className="flex items-center gap-3 p-2 h-14">
              {/* Box for Supplier Signature / stamp */}
            </div>
          </div>
        </div>

      </div>

      {/* BRANDED FOOTER IMAGE */}
      <div className="w-full print-document-footer">
        <img src="/po-footer.png" alt="Jedar Steel Factory PO Footer" className="w-full h-auto object-cover" />
      </div>

      {/* ACTION BUTTON */}
      <div className="px-12 mt-8 mb-4 flex justify-end print:hidden">
        <button 
          onClick={() => window.print()}
          className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-12 px-8 flex items-center shadow-xl shadow-[#17686F]/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
        >
          <Printer className="h-4 w-4" /> Print / Save as PDF
        </button>
      </div>
    </div>
  )
}
