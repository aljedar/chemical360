/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import { numberToWords } from "@/lib/utils/number-to-words"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { Printer } from "lucide-react"

const MapPinIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 flex-shrink-0">
    <circle cx="12" cy="12" r="12" fill="#17686F" />
    <path d="M12 6.5c-1.93 0-3.5 1.57-3.5 3.5 0 2.62 3.5 6.5 3.5 6.5s3.5-3.88 3.5-6.5c0-1.93-1.57-3.5-3.5-3.5zm0 4.75c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25z" fill="#ffffff" />
  </svg>
);

const MailIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 flex-shrink-0">
    <circle cx="12" cy="12" r="12" fill="#17686F" />
    <path d="M17.5 8h-11c-.83 0-1.5.67-1.5 1.5v5c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-5c0-.83-.67-1.5-1.5-1.5zm-5.5 4l-4.5-3h9l-4.5 3z" fill="#ffffff" />
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 flex-shrink-0">
    <circle cx="12" cy="12" r="12" fill="#17686F" />
    <path d="M15.5 13.5c-.6 0-1.2-.1-1.7-.3-.2-.1-.4 0-.5.2l-1.1 1.1c-1.6-.8-2.9-2.1-3.7-3.7l1.1-1.1c.1-.1.2-.3.2-.5-.2-.5-.3-1.1-.3-1.7 0-.3-.3-.6-.6-.6h-1.9c-.3 0-.6.3-.6.6 0 5 4 9 9 9 .3 0 .6-.3.6-.6v-1.9c0-.3-.3-.6-.6-.6z" fill="#ffffff" />
  </svg>
);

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
        <img src="/po-header.png" alt="Rockany Construction Chemicals PO Header" className="w-full h-auto object-cover" />
      </div>

      <div className="px-12 py-8 space-y-6">
        {/* HEADER SECTION */}
        <div className="grid grid-cols-2 gap-4">
          {/* LEFT RCC INFO */}
          <div className="space-y-2 mt-1">
            <h2 className="text-xl font-black text-black tracking-tight">Rockany Construction Chemicals ®</h2>
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-2">
                <MapPinIcon />
                <p className="text-[10px] text-slate-800 font-bold leading-tight">P.O. Box 4462, New Industrial Area, Um Al Quwain, U.A.E.</p>
              </div>
              <div className="flex items-center gap-2">
                <MailIcon />
                <p className="text-[10px] text-slate-800 font-bold">info@rockanyplus.com</p>
              </div>
              <div className="flex items-center gap-2">
                <PhoneIcon />
                <p className="text-[10px] text-slate-800 font-bold">+971 6 534 4172 / +971 56 460 2301</p>
              </div>
            </div>
          </div>

          {/* RIGHT META & SUPPLIER TABLE */}
          <div>
            <table className="w-full border-collapse border border-black text-center text-[10px] font-bold">
              <tbody>
                <tr>
                  <td className="w-[35%] bg-[#07292A] text-white p-1 border border-black">LPO N°</td>
                  <td className="w-[45%] bg-[#07292A] text-white p-1 border border-black">{po.poNumber}</td>
                  <td className="w-[20%] bg-[#07292A] text-white p-1 border border-black">{rev}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Date of Issue</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{dateIssued}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Company</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{supplier?.name || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">TRN N°</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{supplier?.trn || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Address</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium leading-tight">{supplier?.address || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">E-mail</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{supplier?.email || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black p-1 border border-black">Phone Number</td>
                  <td colSpan={2} className="bg-white text-black p-1 border border-black font-medium">{supplier?.phone || "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div>
          {(() => {
            const currency = po.currency || "AED"
            const currencyLabel = currency // Formal code: USD, EUR, AED
            const vatRate = po.vatRate !== undefined && po.vatRate !== null ? po.vatRate : 5.0
            const vatAmount = subtotal * (vatRate / 100)
            const grandTotal = subtotal + vatAmount

            return (
              <>
                <table className="w-full border-collapse border border-black text-[10px] text-center">
                  <thead>
                    <tr className="bg-[#17686F] text-white font-bold">
                      <th className="p-1 border border-black w-12">Item N°</th>
                      <th className="p-1 border border-black text-center">Item Description</th>
                      <th className="p-1 border border-black w-14">Unit</th>
                      <th className="p-1 border border-black w-24">Unit Price ({currencyLabel})</th>
                      <th className="p-1 border border-black w-20">Quantity</th>
                      <th className="p-1 border border-black w-28">Amount ({currencyLabel})</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item: any, idx: number) => (
                      <tr key={idx} className="bg-white text-black font-normal">
                        <td className="p-1 border border-black">{idx + 1}</td>
                        <td className="p-1 border border-black text-center leading-tight">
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
                      <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Subtotal Before Tax</td>
                      <td className="p-1 border border-black text-center font-bold">{currencyLabel} {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr className="font-bold">
                      <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Tax (VAT {vatRate}%)</td>
                      <td className="p-1 border border-black text-center font-bold">{currencyLabel} {vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    </tr>
                    <tr className="font-bold">
                      <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Total Amount After Tax</td>
                      <td className="p-1 border border-black text-center font-bold">{currencyLabel} {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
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

                {po.currency && po.currency !== "AED" && (
                  <div className="text-[9px] font-bold text-slate-600 bg-slate-50 p-2 border border-slate-200 rounded text-center mt-2">
                    * Amounts shown in {po.currency} ({po.currency === "USD" ? "$" : "€"}). Local AED Equivalent: AED {(grandTotal * (po.exchangeRate || 1.0)).toLocaleString(undefined, { minimumFractionDigits: 2 })} (Exchange Rate: 1 {po.currency} = {po.exchangeRate} AED)
                  </div>
                )}
              </>
            )
          })()}
        </div>

        {/* TERMS AND CONDITIONS */}
        {(() => {
          const isValidTerm = (term: any) => term && String(term).trim() !== "0" && String(term).trim() !== "" && String(term).trim().toLowerCase() !== "null";
          return (
            <div className="space-y-2">
              <h3 className="text-[11px] font-black tracking-wider text-black uppercase text-center">TERMS AND CONDITIONS</h3>
              <ul className="text-[9px] text-black space-y-1 pl-1 list-none font-normal leading-relaxed">
                {isValidTerm(po.paymentTerms) && (
                  <li><span className="font-bold">o Payment Terms: </span>{po.paymentTerms}</li>
                )}
                {isValidTerm(po.deliveryTerms) && (
                  <li><span className="font-bold">o Delivery Terms: </span>{po.deliveryTerms}</li>
                )}
                {isValidTerm(po.leadTime) && (
                  <li><span className="font-bold">o Lead Time: </span>{po.leadTime}</li>
                )}
                <li><span className="font-bold">o Remarks: </span></li>
              </ul>
            </div>
          );
        })()}

        {/* Remarks Box */}
        <div className="space-y-1.5 mt-2">
          <div className="border border-black p-2.5 text-[9px] text-black font-normal leading-tight space-y-1 whitespace-pre-wrap min-h-[35px]">
            {po.generalRemarks && po.generalRemarks !== "0" ? po.generalRemarks : ""}
          </div>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-2 border border-black text-[10px]">
          {/* Prepared by */}
          <div className="border-r border-black flex flex-col">
            <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
              Prepared by
            </div>
            <div className="flex items-center gap-3 p-2 h-14">
              {po.authorizedBySignature ? (
                <img src={po.authorizedBySignature} alt="Prepared Signature" className="h-10 w-16 object-contain" />
              ) : null}
              {po.authorizedBy ? (
                <div className="flex flex-col justify-center leading-none">
                  <span className="font-bold text-[8.5px]">Digitally signed by {po.authorizedBy}</span>
                  <span className="text-[7.5px] text-slate-400 mt-1">Date: {formatSignatureDate(po.createdAt)}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Approved by */}
          <div className="flex flex-col">
            <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
              Approved by
            </div>
            <div className="flex items-center gap-3 p-2 h-14">
              {(po.controlStatus === "APPROVED" || po.controlStatus === "BILLED") && (po.approvedBy || po.authorizedBy) ? (
                <>
                  {(po.approvedBySignature || po.authorizedBySignature) ? (
                    <img src={po.approvedBySignature || po.authorizedBySignature} alt="Approved Signature" className="h-10 w-16 object-contain" />
                  ) : null}
                  <div className="flex flex-col justify-center leading-none">
                    <span className="font-bold text-[8.5px]">Digitally signed by {po.approvedBy || po.authorizedBy}</span>
                    <span className="text-[7.5px] text-slate-400 mt-1">Date: {formatSignatureDate(po.updatedAt || po.createdAt)}</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center w-full text-[8px] italic text-slate-400">
                  Pending Management Approval
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* BRANDED FOOTER IMAGE */}
      <div className="w-full print-document-footer">
        <img src="/po-footer.png" alt="Rockany Construction Chemicals PO Footer" className="w-full h-auto object-cover" />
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
