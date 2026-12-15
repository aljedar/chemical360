"use client"

import { numberToWords } from "@/lib/utils/number-to-words"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { formatDate } from "@/lib/utils"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export function ProformaInvoiceView({ invoice, settings }: { invoice: any, settings?: any }) {
  const client = {
    name: invoice.clientName || invoice.quotation?.enquiry?.client?.name,
    trn: invoice.clientTrn || invoice.quotation?.enquiry?.client?.trn,
    address: invoice.clientAddress || invoice.quotation?.enquiry?.client?.address,
    email: invoice.clientEmail || invoice.quotation?.enquiry?.client?.email,
    phone: invoice.clientPhone || invoice.quotation?.enquiry?.client?.phone,
  }
  
  const items = invoice.items && invoice.items.length > 0 
    ? invoice.items.map((i: any) => ({
        description: i.description || "N/A",
        unit: i.unit || "PCS",
        price: Number(i.unitPrice) || 0,
        qty: Number(i.quantity) || 0
      }))
    : (invoice.quotation?.quotationItems || []).map((i: any) => ({
        description: i.name + (i.spec ? ` (${i.spec})` : ""),
        unit: i.unit || "PCS",
        price: Number(i.unitPrice) || 0,
        qty: Number(i.qty) || 0
      }))

  const subtotal = items.reduce((sum: number, i: any) => sum + (i.price * i.qty), 0)
  const total = subtotal + invoice.vatAmount

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  return (
    <div className="bg-white max-w-4xl mx-auto font-sans text-black overflow-hidden print-document print:shadow-none print:border-0 print:p-0">
      {/* BRANDED HEADER IMAGE */}
      <div className="w-full">
        <img src="/piheader.png" alt="Rockany Construction Chemicals Header" className="w-full h-auto object-cover" />
      </div>

      <div className="px-12 pt-2 pb-16 space-y-5">
        {/* META TABLES CONTAINER */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* LEFT TABLE: BILL TO */}
          <div>
            <table className="w-full border-collapse border border-black text-center text-[11px]">
              <tbody>
                <tr>
                  <td className="w-[30%] bg-[#17686F] text-white font-bold p-1.5 border border-black">Bill to</td>
                  <td className="w-[70%] bg-[#17686F] text-white font-bold p-1.5 border border-black leading-tight">{client?.name}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">TRN N°</td>
                  <td className="bg-white text-black p-1.5 border border-black">{client?.trn || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">Address</td>
                  <td className="bg-white text-black p-1.5 border border-black leading-tight">{client?.address || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">E-mail</td>
                  <td className="bg-white text-black p-1.5 border border-black">{client?.email || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">Phone Number</td>
                  <td className="bg-white text-black p-1.5 border border-black">{client?.phone || "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* RIGHT TABLE: DOCUMENT INFO */}
          <div>
            <table className="w-full border-collapse border border-black text-center text-[11px]">
              <tbody>
                <tr>
                  <td className="w-[40%] bg-[#17686F] text-white font-bold p-1.5 border border-black">Proforma Invoice N°</td>
                  <td className="w-[40%] bg-[#17686F] text-white font-bold p-1.5 border border-black">{(invoice.invoiceNumber || "").split(' REV')[0].split(' rev')[0]}</td>
                  <td className="w-[20%] bg-[#17686F] text-white font-bold p-1.5 border border-black">REV{invoice.revision || 0}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">Date of Issue</td>
                  <td colSpan={2} className="bg-white text-black p-1.5 border border-black">{formatDate(invoice.issuedAt)}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">LPO N°</td>
                  <td colSpan={2} className="bg-white text-black p-1.5 border border-black">{invoice.jobOrder?.clientPurchaseOrder || invoice.lpoNumber || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">Quotation N°</td>
                  <td colSpan={2} className="bg-white text-black p-1.5 border border-black">{invoice.quotation?.quotationNumber || invoice.quotation?.enquiry?.enquiryNumber || "N/A"}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">Due Date</td>
                  <td colSpan={2} className="bg-white text-black p-1.5 border border-black">{formatDate(invoice.dueDate)}</td>
                </tr>
                <tr>
                  <td className="bg-white text-black font-bold p-1.5 border border-black">Place of Delivery</td>
                  <td colSpan={2} className="bg-white text-black p-1.5 border border-black leading-tight">{client?.address || "N/A"}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* ITEMS TABLE */}
        <div>
          <table className="w-full border-collapse border border-black text-center text-[11px]">
            <thead>
              <tr className="bg-[#17686F] text-white font-bold">
                <th className="p-1.5 border border-black w-16 font-bold">Item N°</th>
                <th className="p-1.5 border border-black font-bold">Item Description</th>
                <th className="p-1.5 border border-black w-16 font-bold">Unit</th>
                <th className="p-1.5 border border-black w-32 font-bold">Unit Price (AED)</th>
                <th className="p-1.5 border border-black w-20 font-bold">Quantity</th>
                <th className="p-1.5 border border-black w-32 font-bold">Amount (AED)</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item: any, idx: number) => (
                <tr key={idx} className="bg-white text-black">
                  <td className="p-1.5 border border-black">{idx + 1}</td>
                  <td className="p-1.5 border border-black text-center leading-tight">{item.description}</td>
                  <td className="p-1.5 border border-black">{item.unit}</td>
                  <td className="p-1.5 border border-black">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-1.5 border border-black">{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-1.5 border border-black">{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
              ))}
              {/* SUB-TOTAL */}
              <tr className="bg-[#17686F] text-white">
                <td colSpan={5} className="p-1.5 border border-black text-center font-bold">Subtotal Before Tax</td>
                <td className="p-1.5 bg-white text-black font-bold border border-black">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
              {/* VAT */}
              <tr className="bg-[#17686F] text-white">
                <td colSpan={5} className="p-1.5 border border-black text-center font-bold">Tax (VAT 5%)</td>
                <td className="p-1.5 bg-white text-black font-bold border border-black">{invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
              {/* TOTAL */}
              <tr className="bg-[#17686F] text-white">
                <td colSpan={5} className="p-1.5 border border-black text-center font-bold">Total Amount After Tax</td>
                <td className="p-1.5 bg-white text-black font-bold border border-black">{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
              {/* WORDS */}
              <tr className="bg-[#07292A] text-white">
                <td colSpan={6} className="p-0 border border-black">
                  <div className="flex w-full">
                    <div style={{ width: "30%" }} className="border-r border-white p-1.5 flex items-center justify-center font-bold">Total in Words</div>
                    <div style={{ width: "70%" }} className="p-1.5 flex items-center justify-center text-center font-bold">{totalInWords}</div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* BENEFICIARY DETAILS */}
        <div className="space-y-3 pt-2 px-2">
          <h3 className="text-[13px] font-medium text-black">BENEFICIARY DETAILS</h3>
          <ul className="text-[12px] space-y-1 font-medium text-black">
            <li className="flex"><span className="w-5 text-center">o</span> <span className="font-bold mr-1">Beneficiary Name:</span> <span>{settings?.companyName || "Rockany Construction Chemicals"}</span></li>
            <li className="flex"><span className="w-5 text-center">o</span> <span className="font-bold mr-1">Bank Name:</span> <span>{settings?.bankName || "The National Bank of Ras Al Khaimah (P.S.C.)"}</span></li>
            <li className="flex"><span className="w-5 text-center">o</span> <span className="font-bold mr-1">Account N°:</span> <span>{settings?.accountNumber || "0573646683001"}</span></li>
            <li className="flex"><span className="w-5 text-center">o</span> <span className="font-bold mr-1">Swift Code:</span> <span>{settings?.swiftCode || "NRAKAEAK"}</span></li>
            <li className="flex"><span className="w-5 text-center">o</span> <span className="font-bold mr-1">IBAN N°:</span> <span>{settings?.iban || "AE82 0400 0005 7364 6683 001"}</span></li>
            <li className="flex"><span className="w-5 text-center">o</span> <span className="font-bold mr-1">Remarks:</span> <span></span></li>
          </ul>
          
          <div className="border border-black p-3 text-[12px] text-black bg-white mt-4 min-h-[100px] whitespace-pre-wrap">
            {invoice.remarks || invoice.paymentTerms || "- CDC (100 % payment by cheque on delivery)."}
          </div>
        </div>

        {/* SIGNatures */}
        <div className="grid grid-cols-2 border border-black text-[10px] bg-white mb-6 relative">
          {/* Center Seal */}
          <img src="/jsf-seal.png" alt="Company Stamp" className="absolute top-[50%] left-1/2 -translate-x-1/2 -translate-y-1/2 h-[10.5rem] w-[10.5rem] object-contain pointer-events-none z-20 contrast-[1.4] brightness-[0.7] saturate-[1.4]" />
          
          {/* Beneficiary Signature */}
          <div className="border-r border-black flex flex-col">
            <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
              Beneficiary Signature
            </div>
            <div className="flex items-center gap-3 p-2 h-14 justify-center">
              {invoice.status !== "DRAFT" && invoice.authorizedBySignature ? (
                <img src={invoice.authorizedBySignature} alt="Signature" className="h-10 w-16 object-contain mix-blend-multiply opacity-90 relative z-10" />
              ) : invoice.status !== "DRAFT" && invoice.preparedBySignature ? (
                <img src={invoice.preparedBySignature} alt="Signature" className="h-10 w-16 object-contain mix-blend-multiply opacity-90 relative z-10" />
              ) : null}
              {invoice.status !== "DRAFT" && (invoice.authorizedByName || invoice.preparedBy) ? (
                <div className="flex flex-col justify-center leading-none relative z-10">
                  <span className="font-bold text-[8.5px]">Digitally signed by {invoice.authorizedByName || invoice.preparedBy}</span>
                  <span className="text-[7.5px] text-slate-400 mt-1">Date: {formatSignatureDate(new Date())}</span>
                </div>
              ) : null}
            </div>
          </div>

          {/* Client's Signature */}
          <div className="flex flex-col">
            <div className="bg-[#07292A] text-white text-[9px] font-bold text-center py-1 border-b border-black">
              Client's Signature
            </div>
            <div className="flex items-center gap-3 p-2 h-14">
              {/* Empty space for physical signature */}
            </div>
          </div>
        </div>
      </div>

      {/* BRANDED FOOTER IMAGE */}
      <div className="w-full print-document-footer">
        <img src="/pifooter.png" alt="Rockany Construction Chemicals Footer" className="w-full h-auto object-cover" />
      </div>

      <div className="p-8 flex justify-end print:hidden bg-slate-50">
        <a 
          href={`/dashboard/invoices/${invoice.id}/pdf`}
          download={`ProformaInvoice-${(invoice.invoiceNumber || "Invoice").replace(/[/\\?%*:|"<>]/g, "-")}.pdf`}
          className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-12 px-8 flex items-center shadow-xl shadow-[#17686F]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Printer className="h-4 w-4" /> Download PDF Document
        </a>
      </div>
    </div>
  )
}
