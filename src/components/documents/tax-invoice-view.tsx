"use client"

import { numberToWords } from "@/lib/utils/number-to-words"
import { Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"

interface TaxInvoiceViewProps {
  invoice: any;
  settings?: any;
}

function formatDateEU(d: any) {
  if (!d) return "-";
  const date = new Date(d);
  if (isNaN(date.getTime())) return "-";
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function TaxInvoiceView({ invoice, settings }: TaxInvoiceViewProps) {
  const client = {
    name: invoice.clientName || invoice.jobOrder?.quotation?.enquiry?.client?.name || invoice.quotation?.enquiry?.client?.name,
    trn: invoice.clientTrn || invoice.jobOrder?.quotation?.enquiry?.client?.trn || invoice.quotation?.enquiry?.client?.trn,
    address: invoice.clientAddress || invoice.jobOrder?.quotation?.enquiry?.client?.address || invoice.quotation?.enquiry?.client?.address,
    email: invoice.clientEmail || invoice.jobOrder?.quotation?.enquiry?.client?.email || invoice.quotation?.enquiry?.client?.email,
    phone: invoice.clientPhone || invoice.jobOrder?.quotation?.enquiry?.client?.phone || invoice.quotation?.enquiry?.client?.phone,
  }

  const items = invoice.items && invoice.items.length > 0 
    ? invoice.items.map((i: any) => ({
        description: i.description || "N/A",
        unit: i.unit || "PCS",
        price: Number(i.unitPrice) || 0,
        qty: Number(i.quantity) || 0
      }))
    : (invoice.deliveryOrder?.items && invoice.deliveryOrder.items.length > 0)
      ? invoice.deliveryOrder.items.map((i: any) => ({
          description: i.jobOrderItem?.itemMaster?.description || i.jobOrderItem?.description || "N/A",
          unit: i.jobOrderItem?.itemMaster?.unit || "PCS",
          price: Number(i.jobOrderItem?.unitPrice) || 0,
          qty: Number(i.qtyDelivered) || 0
        }))
      : (invoice.jobOrder?.items && invoice.jobOrder.items.length > 0)
        ? invoice.jobOrder.items.map((i: any) => ({
            description: i.itemMaster?.description || "N/A",
            unit: i.itemMaster?.unit || "PCS",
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
    <div className="bg-white shadow-2xl rounded-[2.5rem] max-w-4xl mx-auto border border-slate-200 font-sans text-slate-800 overflow-hidden print:shadow-none print:border-0 print:p-0">
      {/* BRANDED HEADER IMAGE */}
      <div className="w-full">
        <img src="/tax-header.png" alt="Rockany Construction Chemicals Tax Header" className="w-full h-auto object-cover" />
      </div>

      <div className="px-12 pt-2 pb-8 space-y-5">

        {/* META TABLES CONTAINER */}
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            {/* LEFT TABLE: BILL TO */}
            <div>
              <table className="w-full border-collapse border border-black text-[11px]">
                <tbody>
                  <tr>
                    <td className="w-1/3 bg-[#17686F] text-white font-bold text-center p-1 border border-black">Bill to</td>
                    <td className="w-2/3 bg-[#17686F] text-white font-bold text-center p-1 border border-black">{client?.name}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">TRN N°</td>
                    <td className="bg-white text-black text-center p-1 border border-black">{client?.trn || "N/A"}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">Address</td>
                    <td className="bg-white text-black text-center p-1 border border-black leading-tight">{client?.address || "N/A"}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">E-mail</td>
                    <td className="bg-white text-black text-center p-1 border border-black">{client?.email || "N/A"}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">Phone Number</td>
                    <td className="bg-white text-black text-center p-1 border border-black">{client?.phone || "N/A"}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* RIGHT TABLE: DOCUMENT INFO */}
            <div>
              <table className="w-full border-collapse border border-black text-[11px]">
                <tbody>
                  <tr>
                    <td className="w-[40%] bg-[#17686F] text-white font-bold text-center p-1 border border-black">Tax Invoice N°</td>
                    <td className="w-[40%] bg-[#17686F] text-white font-bold text-center p-1 border border-black">{invoice.invoiceNumber}</td>
                    <td className="w-[20%] bg-[#17686F] text-white font-bold text-center p-1 border border-black">REV{invoice.revision || 0}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">Date of Issue</td>
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black">{formatDateEU(invoice.issuedAt)}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">LPO N°</td>
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black">{invoice.lpoNumber || invoice.jobOrder?.clientPurchaseOrder || "N/A"}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">Delivery Order N°</td>
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black">{invoice.deliveryOrder?.doNumber || "N/A"}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">Due Date</td>
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black">{formatDateEU(invoice.dueDate)}</td>
                  </tr>
                  <tr>
                    <td className="bg-white text-black font-bold text-center p-1 border border-black">Place of Delivery</td>
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black leading-tight">{client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398"}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* ITEMS TABLE */}
          <div>
            <table className="w-full border-collapse border border-black text-[11px]">
              <thead>
                <tr>
                  <th className="bg-[#17686F] text-white font-bold text-center p-1 border border-black w-12">Item N°</th>
                  <th className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Item Description</th>
                  <th className="bg-[#17686F] text-white font-bold text-center p-1 border border-black w-16">Unit</th>
                  <th className="bg-[#17686F] text-white font-bold text-center p-1 border border-black w-24">Unit Price (AED)</th>
                  <th className="bg-[#17686F] text-white font-bold text-center p-1 border border-black w-24">Quantity</th>
                  <th className="bg-[#17686F] text-white font-bold text-center p-1 border border-black w-28">Amount (AED)</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item: any, idx: number) => (
                <tr key={idx} className="bg-white text-black text-center font-normal">
                  <td className="p-1 border border-black">{idx + 1}</td>
                  <td className="p-1 border border-black text-center">{item.description}</td>
                  <td className="p-1 border border-black">{item.unit}</td>
                  <td className="p-1 border border-black">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black">{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black">{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                ))}
                <tr>
                  <td colSpan={5} className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Subtotal Before Tax</td>
                  <td className="bg-white text-black font-bold text-center p-1 border border-black">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={5} className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Tax (VAT 5%)</td>
                  <td className="bg-white text-black font-bold text-center p-1 border border-black">{invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={5} className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Total Amount After Tax</td>
                  <td className="bg-white text-black font-bold text-center p-1 border border-black">{total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={6} className="p-0 border border-black bg-[#07292A] text-white">
                    <div className="flex w-full">
                      <div style={{ width: "30%" }} className="border-r border-white p-1.5 flex items-center justify-center font-bold">Total in Words</div>
                      <div style={{ width: "70%" }} className="p-1.5 flex items-center justify-center text-center font-bold text-xs">{totalInWords}</div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* BENEFICIARY DETAILS */}
          <div className="mt-4 px-1">
            <h3 className="text-sm font-medium uppercase text-black mb-2 tracking-wide">BENEFICIARY DETAILS</h3>
            <ul className="text-[12px] space-y-1 text-black font-medium pl-1 mb-4 leading-snug">
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Beneficiary Name:</span> {settings?.companyName || "Rockany Construction Chemicals"}</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Bank Name:</span> {settings?.bankName || "The National Bank of Ras Al Khaimah (P.S.C.)"}</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Account N°:</span> {settings?.accountNumber || "0573646683001"}</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Swift Code:</span> {settings?.swiftCode || "NRAKAEAK"}</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">IBAN N°:</span> {settings?.iban || "AE82 0400 0005 7364 6683 001"}</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Remarks:</span></span></li>
            </ul>
            
            <div className="p-4 border border-black min-h-[90px] text-[12px] italic text-black bg-white whitespace-pre-wrap">
              {invoice.remarks || "- CDC (100 % payment by cheque on delivery)."}
            </div>
          </div>

          {/* SIGNATURES */}
          <div className="mt-6 mb-4">
            <div className="grid grid-cols-2 border border-black text-[10px] bg-white relative">
              {/* Center Seal - Authentic visible stamp */}
              <img src="/jsf-seal.png" alt="Company Stamp" className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[10.5rem] w-[10.5rem] object-contain pointer-events-none z-20 contrast-[1.4] brightness-[0.7] saturate-[1.4]" />
              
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
        </div>
      </div>

      {/* BRANDED FOOTER IMAGE */}
      <div className="w-full border-t border-slate-200 print-document-footer">
        <img src="/tax-footer.png" alt="Rockany Construction Chemicals Tax Footer" className="w-full h-auto object-cover" />
      </div>

      <div className="p-8 flex justify-end print:hidden bg-slate-50 border-t border-slate-100">
        <a 
          href={`/dashboard/invoices/${invoice.id}/pdf`}
          download={`TaxInvoice-${(invoice.invoiceNumber || "Invoice").replace(/[/\\?%*:|"<>]/g, "-")}.pdf`}
          className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-12 px-8 flex items-center shadow-xl shadow-[#17686F]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          <Printer className="h-4 w-4" /> Download PDF Document
        </a>
      </div>
    </div>
  )
}
