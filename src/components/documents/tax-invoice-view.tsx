"use client"

import { numberToWords } from "@/lib/utils/number-to-words"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function TaxInvoiceView({ invoice }: { invoice: any }) {
  const client = {
    name: invoice.clientName || invoice.jobOrder?.quotation?.enquiry?.client?.name || invoice.quotation?.enquiry?.client?.name,
    trn: invoice.clientTrn || invoice.jobOrder?.quotation?.enquiry?.client?.trn || invoice.quotation?.enquiry?.client?.trn,
    address: invoice.clientAddress || invoice.jobOrder?.quotation?.enquiry?.client?.address || invoice.quotation?.enquiry?.client?.address,
    email: invoice.clientEmail || invoice.jobOrder?.quotation?.enquiry?.client?.email || invoice.quotation?.enquiry?.client?.email,
    phone: invoice.clientPhone || invoice.jobOrder?.quotation?.enquiry?.client?.phone || invoice.quotation?.enquiry?.client?.phone,
  }

  const items = invoice.items && invoice.items.length > 0 
    ? invoice.items.map((i: any) => ({
        description: i.description,
        unit: i.unit,
        price: i.unitPrice,
        qty: i.quantity
      }))
    : invoice.deliveryOrder 
      ? invoice.deliveryOrder.items.map((i: any) => ({
          description: i.jobOrderItem.itemMaster.description,
          unit: i.jobOrderItem.itemMaster.unit || "PCS",
          price: i.jobOrderItem.unitPrice,
          qty: i.qtyDelivered
        }))
      : invoice.jobOrder?.items?.map((i: any) => ({
          description: i.itemMaster.description,
          unit: i.itemMaster.unit || "PCS",
          price: i.unitPrice,
          qty: i.quantity
        })) || invoice.quotation?.quotationItems?.map((i: any) => ({
          description: i.name + (i.spec ? ` (${i.spec})` : ""),
          unit: "PCS",
          price: i.unitPrice,
          qty: i.qty
        })) || []

  const subtotal = items.reduce((sum: number, i: any) => sum + (i.price * i.qty), 0)
  const total = subtotal + invoice.vatAmount

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  return (
    <div className="bg-white shadow-2xl rounded-[2.5rem] max-w-4xl mx-auto border border-slate-200 font-sans text-slate-800 overflow-hidden print:shadow-none print:border-0 print:p-0">
      {/* BRANDED HEADER IMAGE */}
      <div className="w-full">
        <img src="/pdf-header.png" alt="Jedar Steel Factory Header" className="w-full h-auto object-cover" />
      </div>

      <div className="p-10 space-y-8">
        {/* DOCUMENT TITLE */}
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-black tracking-tight text-[#0f5156] uppercase">TAX INVOICE</h1>
        </div>

        {/* META TABLES CONTAINER */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* LEFT TABLE: BILL TO */}
          <div className="border border-slate-800 rounded-none overflow-hidden">
            <table className="w-full border-collapse">
              <tbody>
                <tr className="border-b border-slate-800">
                  <td className="w-28 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Bill to</td>
                  <td className="p-2 text-[11px] font-black text-slate-900 align-middle">{client?.name}</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-28 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">TRN N°</td>
                  <td className="p-2 text-[11px] font-bold text-slate-700 align-middle">{client?.trn || "N/A"}</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-28 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Address</td>
                  <td className="p-2 text-[10px] font-medium text-slate-600 align-middle leading-relaxed">{client?.address || "N/A"}</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-28 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">E-mail</td>
                  <td className="p-2 text-[10px] font-bold text-slate-500 align-middle">{client?.email || "N/A"}</td>
                </tr>
                <tr>
                  <td className="w-28 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Phone Number</td>
                  <td className="p-2 text-[10px] font-bold text-slate-500 align-middle">{client?.phone || "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* RIGHT TABLE: DOCUMENT INFO */}
          <div className="border border-slate-800 rounded-none overflow-hidden">
            <table className="w-full border-collapse">
              <tbody>
                <tr className="border-b border-slate-800">
                  <td className="w-36 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Tax Invoice N°</td>
                  <td className="p-2 text-[11px] font-black text-[#17686F] align-middle">{invoice.invoiceNumber}</td>
                  <td className="w-16 bg-[#17686F] text-white font-black text-[10px] text-center p-2 border-l border-slate-800 align-middle">REV0</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-36 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Date of Issue</td>
                  <td colSpan={2} className="p-2 text-[11px] font-bold text-slate-700 align-middle">{new Date(invoice.issuedAt).toLocaleDateString()}</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-36 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">LPO N°</td>
                  <td colSpan={2} className="p-2 text-[11px] font-bold text-slate-700 align-middle">{invoice.lpoNumber || invoice.jobOrder?.clientPurchaseOrder || "N/A"}</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-36 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Delivery Order N°</td>
                  <td colSpan={2} className="p-2 text-[11px] font-bold text-slate-700 align-middle">{invoice.deliveryOrder?.doNumber || "N/A"}</td>
                </tr>
                <tr className="border-b border-slate-800">
                  <td className="w-36 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Due Date</td>
                  <td colSpan={2} className="p-2 text-[11px] font-bold text-slate-700 align-middle">{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</td>
                </tr>
                <tr>
                  <td className="w-36 bg-[#17686F] text-white font-black text-[10px] uppercase tracking-wider p-2 border-r border-slate-800 align-middle">Place of Delivery</td>
                  <td colSpan={2} className="p-2 text-[10px] font-medium text-slate-600 align-middle leading-relaxed">{client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div className="border border-slate-800 overflow-hidden">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-[#17686F] text-white text-[10px] font-black uppercase tracking-wider border-b border-slate-800">
                <th className="p-2.5 border-r border-slate-800 text-center w-16">Item N°</th>
                <th className="p-2.5 border-r border-slate-800 text-left">Item Description</th>
                <th className="p-2.5 border-r border-slate-800 text-center w-20">Unit</th>
                <th className="p-2.5 border-r border-slate-800 text-right w-36">Unit Price (AED)</th>
                <th className="p-2.5 border-r border-slate-800 text-right w-28">Quantity</th>
                <th className="p-2.5 text-right w-40">Amount (AED)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, idx: number) => (
                <tr key={idx} className="border-b border-slate-800 text-[11px] font-bold text-slate-700">
                  <td className="p-2.5 border-r border-slate-800 text-center">{idx + 1}</td>
                  <td className="p-2.5 border-r border-slate-800 text-left text-slate-900">{item.description}</td>
                  <td className="p-2.5 border-r border-slate-800 text-center">{item.unit}</td>
                  <td className="p-2.5 border-r border-slate-800 text-right">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-2.5 border-r border-slate-800 text-right">{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-2.5 text-right text-slate-900">{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
              ))}
              {/* SUB-TOTAL */}
              <tr className="bg-[#17686F] text-white text-[11px] border-b border-slate-800">
                <td colSpan={5} className="p-2 border-r border-slate-800 text-right font-black">Subtotal Before Tax</td>
                <td className="p-2 text-right bg-white text-slate-900 font-black">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              {/* VAT */}
              <tr className="bg-[#17686F] text-white text-[11px] border-b border-slate-800">
                <td colSpan={5} className="p-2 border-r border-slate-800 text-right font-black">Tax (VAT 5%)</td>
                <td className="p-2 text-right bg-white text-slate-900 font-black">{invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              {/* TOTAL */}
              <tr className="bg-[#17686F] text-white text-[11px] border-b border-slate-800">
                <td colSpan={5} className="p-2 border-r border-slate-800 text-right font-black">Total Amount After Tax</td>
                <td className="p-2 text-right bg-white text-slate-900 font-black">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>
              {/* WORDS */}
              <tr className="text-[11px]">
                <td className="p-2 bg-[#17686F] text-white font-black text-center border-r border-slate-800 w-32" colSpan={1}>Total in Words</td>
                <td className="p-2 text-left bg-slate-50 italic font-black text-slate-800 tracking-wide uppercase text-[10px]" colSpan={5}>
                  {totalInWords}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* BOTTOM BENEFICIARY & SIGNATURES AREA */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          <div className="space-y-4">
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-800">Beneficiary Details</h3>
            <ul className="text-[11px] space-y-1.5 font-bold text-slate-600 tracking-wide pl-1">
              <li className="flex"><span className="w-5 text-center">o</span> <span className="text-slate-500 mr-1">Beneficiary Name:</span> <span className="text-slate-800">Jedar Steel Factory LLC</span></li>
              <li className="flex"><span className="w-5 text-center">o</span> <span className="text-slate-500 mr-1">Bank Name:</span> <span className="text-slate-800">National Bank of Umm Al Quwain</span></li>
              <li className="flex"><span className="w-5 text-center">o</span> <span className="text-slate-500 mr-1">Account N°:</span> <span className="text-slate-800">0186463292</span></li>
              <li className="flex"><span className="w-5 text-center">o</span> <span className="text-slate-500 mr-1">Swift Code:</span> <span className="text-slate-800">UMMQAEADXXX</span></li>
              <li className="flex"><span className="w-5 text-center">o</span> <span className="text-slate-500 mr-1">IBAN N°:</span> <span className="text-slate-800">AE37042000000186463292</span></li>
              <li className="flex"><span className="w-5 text-center">o</span> <span className="text-slate-500 mr-1">Remarks:</span> <span className="text-slate-800"></span></li>
            </ul>
            <div className="p-3 border border-slate-800 rounded-none italic text-[11px] font-bold text-slate-700 bg-white">
              - CDC (100 % payment by cheque on delivery).
            </div>
          </div>

          {/* SIGNATURES BLOCK */}
          <div className="relative border border-slate-800 flex flex-col h-48">
            <div className="grid grid-cols-2 text-center text-white text-[10px] font-black uppercase tracking-wider border-b border-slate-800 bg-[#17686F]">
              <div className="p-2 border-r border-slate-800">Beneficiary Signature</div>
              <div className="p-2">Client's Signature</div>
            </div>
            <div className="flex-1 grid grid-cols-2 relative">
              <div className="border-r border-slate-800 h-full"></div>
              <div className="h-full"></div>

              {/* PREMIUM STAMP OVERLAY */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none flex items-center justify-center opacity-85 rotate-[-12deg]">
                <div className="w-24 h-24 rounded-full border-2 border-emerald-600/70 p-0.5 flex items-center justify-center bg-white/10 backdrop-blur-[0.5px]">
                  <div className="w-full h-full rounded-full border border-emerald-600/70 border-dashed flex flex-col items-center justify-center p-1 text-center text-emerald-600/80">
                    <span className="text-[6px] font-black tracking-widest leading-none uppercase">Jedar Steel</span>
                    <svg className="w-6 h-6 my-0.5 text-emerald-600/80 fill-current" viewBox="0 0 24 24">
                      <path d="M17,8C8,10 5.9,16.17 3.82,21.34L2.18,20.66C4.26,15.49 6.1,9.2 15,7C14,5 12,3 9,3C4,3 2,6 2,11C2,17 7,22 13,22C17.5,22 22,17.5 22,13C22,7 18,3.5 17,8Z" />
                    </svg>
                    <span className="text-[5px] font-bold uppercase tracking-tighter">Factory L.L.C</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BRANDED FOOTER IMAGE */}
      <div className="w-full border-t border-slate-200">
        <img src="/pdf-footer.png" alt="Jedar Steel Factory Footer" className="w-full h-auto object-cover" />
      </div>

      <div className="p-8 flex justify-end print:hidden bg-slate-50 border-t border-slate-100">
        <a 
          href={`/dashboard/invoices/${invoice.id}/pdf`}
          download
          className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-12 px-8 flex items-center shadow-xl shadow-[#17686F]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Printer className="h-4 w-4" /> Download PDF Document
        </a>
      </div>
    </div>
  )
}
