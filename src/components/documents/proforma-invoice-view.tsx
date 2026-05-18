"use client"

import { numberToWords } from "@/lib/utils/number-to-words"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ProformaInvoiceView({ invoice }: { invoice: any }) {
  const client = invoice.quotation?.enquiry?.client || invoice.jobOrder?.quotation?.enquiry?.client
  const items = (invoice.quotation?.quotationItems || invoice.jobOrder?.quotation?.quotationItems || []).map((i: any) => ({
    description: i.name,
    unit: "PCS", // Fallback
    price: i.unitPrice,
    qty: i.qty
  }))

  const subtotal = items.reduce((sum: number, i: any) => sum + (i.price * i.qty), 0)
  const total = subtotal + invoice.vatAmount

  return (
    <div className="bg-white p-12 shadow-2xl rounded-[2rem] max-w-4xl mx-auto border border-slate-100 font-sans text-slate-900 print:shadow-none print:border-0 print:p-0">
      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-12">
        <div className="space-y-4">
          <div className="bg-[#17686F] px-4 py-2 rounded-lg inline-block">
             <span className="text-white font-black text-sm uppercase tracking-widest">Bill to</span>
          </div>
          <div className="pl-2 space-y-1">
            <p className="font-black text-lg uppercase tracking-tight">{client?.name}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">SIREN N°: {client?.clientCode || "N/A"}</p>
            <p className="text-[10px] font-medium text-slate-500 max-w-xs leading-relaxed">{client?.address || "Zone Industrielle des Gatines, 89170 Saint-Fargeau, France"}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{client?.email}</p>
            <p className="text-[10px] font-bold text-slate-400 tracking-widest">{client?.phone}</p>
          </div>
        </div>

        <div className="w-80">
           <table className="w-full border-collapse border border-slate-200">
             <thead>
               <tr className="bg-[#17686F] text-white text-[9px] font-black uppercase tracking-widest">
                 <th className="p-2 border border-slate-300 text-left">Proforma Invoice N°</th>
                 <th className="p-2 border border-slate-300 text-right">{invoice.invoiceNumber}</th>
                 <th className="p-2 border border-slate-300 text-right">REV0</th>
               </tr>
             </thead>
             <tbody className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Date of Issue</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">{new Date(invoice.issuedAt).toLocaleDateString()}</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">LPO N°</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">N/A</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Quotation N°</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">{invoice.quotation?.enquiry?.enquiryNumber || "N/A"}</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Due Date</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Place of Delivery</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right text-[8px] leading-tight italic">Zone Industrielle des Gatines, France</td>
               </tr>
             </tbody>
           </table>
        </div>
      </div>

      {/* ITEMS TABLE */}
      <table className="w-full border-collapse border border-slate-200 mb-8">
        <thead className="bg-[#17686F] text-white text-[9px] font-black uppercase tracking-widest">
          <tr>
            <th className="p-3 border border-slate-300 text-left w-12">Item N°</th>
            <th className="p-3 border border-slate-300 text-left">Item Description</th>
            <th className="p-3 border border-slate-300 text-center w-16">Unit</th>
            <th className="p-3 border border-slate-300 text-right w-24">Unit Price (AED)</th>
            <th className="p-3 border border-slate-300 text-right w-20">Quantity</th>
            <th className="p-3 border border-slate-300 text-right w-28">Amount (AED)</th>
          </tr>
        </thead>
        <tbody className="text-[10px] font-bold text-slate-700 uppercase tracking-tight">
          {items.map((item: any, idx: number) => (
            <tr key={idx} className="h-10">
              <td className="p-3 border border-slate-200 text-center">{idx + 1}</td>
              <td className="p-3 border border-slate-200">{item.description}</td>
              <td className="p-3 border border-slate-200 text-center">{item.unit}</td>
              <td className="p-3 border border-slate-200 text-right">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              <td className="p-3 border border-slate-200 text-right">{item.qty.toLocaleString()}</td>
              <td className="p-3 border border-slate-200 text-right">{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
            </tr>
          ))}
          <tr className="bg-[#17686F] text-white">
            <td colSpan={5} className="p-2 border border-slate-300 text-right font-black">Subtotal Before Tax</td>
            <td className="p-2 border border-slate-300 text-right font-black">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
          </tr>
          <tr className="bg-[#17686F] text-white">
            <td colSpan={5} className="p-2 border border-slate-300 text-right font-black">Tax (VAT 5%)</td>
            <td className="p-2 border border-slate-300 text-right font-black">{invoice.vatAmount > 0 ? invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "N/A"}</td>
          </tr>
          <tr className="bg-[#17686F] text-white">
            <td colSpan={5} className="p-2 border border-slate-300 text-right font-black">Total Amount After Tax</td>
            <td className="p-2 border border-slate-300 text-right font-black">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
          </tr>
          <tr>
            <td className="p-2 border border-slate-200 bg-[#17686F] text-white font-black text-right" colSpan={1}>Total in Words</td>
            <td className="p-2 border border-slate-200 text-left bg-slate-50 italic text-[9px] lowercase font-black tracking-widest" colSpan={5}>
                {numberToWords(total)} Only
            </td>
          </tr>
        </tbody>
      </table>

      {/* FOOTER / PAYMENT TERMS */}
      <div className="grid grid-cols-2 gap-12 mt-12">
        <div className="space-y-4">
          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]">Beneficiary Details</p>
          <div className="text-[9px] space-y-1 font-bold text-slate-500 uppercase tracking-widest list-none">
             <li>• <span className="text-slate-400">Name:</span> Jedar Steel Factory LLC</li>
             <li>• <span className="text-slate-400">Bank:</span> The National Bank of Ras Al Khaimah (P.S.C.)</li>
             <li>• <span className="text-slate-400">Account N°:</span> 0573646683001</li>
             <li>• <span className="text-slate-400">Swift:</span> NRAKAEAK</li>
             <li>• <span className="text-slate-400">IBAN N°:</span> AE82 0400 0005 7364 6683 001</li>
          </div>
          <div className="mt-8 p-6 border border-slate-200 rounded-3xl bg-slate-50 text-[9px] text-slate-500 leading-relaxed whitespace-pre-wrap">
             <span className="font-black text-slate-400 uppercase tracking-widest block mb-2 underline underline-offset-4">Payment terms:</span>
             {invoice.paymentTerms}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
           <div className="border border-slate-200 rounded-2xl flex flex-col items-center justify-end p-4 h-40">
              <div className="h-px w-full bg-slate-200 mb-2" />
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-300">Beneficiary Signature</span>
           </div>
           <div className="border border-slate-200 rounded-2xl flex flex-col items-center justify-end p-4 h-40">
              <div className="h-px w-full bg-slate-200 mb-2" />
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-300">Client's Signature</span>
           </div>
        </div>
      </div>

      <div className="mt-12 flex justify-end print:hidden">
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
