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
        <img src="/tax-header.png" alt="Jedar Steel Factory Tax Header" className="w-full h-auto object-cover" />
      </div>

      <div className="px-12 py-8 space-y-6">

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
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black">{new Date(invoice.issuedAt).toLocaleDateString()}</td>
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
                    <td colSpan={2} className="bg-white text-black text-center p-1 border border-black">{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</td>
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
                  <tr key={idx} className="bg-white text-black text-center">
                    <td className="p-1 border border-black font-bold">{idx + 1}</td>
                    <td className="p-1 border border-black text-left font-bold">{item.description}</td>
                    <td className="p-1 border border-black font-bold">{item.unit}</td>
                    <td className="p-1 border border-black font-bold">{item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="p-1 border border-black font-bold">{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                    <td className="p-1 border border-black font-bold">{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  </tr>
                ))}
                <tr>
                  <td colSpan={5} className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Subtotal Before Tax</td>
                  <td className="bg-white text-black font-bold text-center p-1 border border-black">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={5} className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Tax (VAT 5%)</td>
                  <td className="bg-white text-black font-bold text-center p-1 border border-black">{invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={5} className="bg-[#17686F] text-white font-bold text-center p-1 border border-black">Total Amount After Tax</td>
                  <td className="bg-white text-black font-bold text-center p-1 border border-black">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td colSpan={6} className="p-0 border border-black bg-[#07292A] text-white">
                    <div className="flex w-full">
                      <div style={{ width: "30%" }} className="border-r border-white p-1.5 flex items-center justify-center font-bold">Total in Words</div>
                      <div style={{ width: "70%" }} className="p-1.5 flex items-center justify-center text-center italic">{totalInWords}</div>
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
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Beneficiary Name:</span> Jedar Steel Factory LLC</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Bank Name:</span> The National Bank of Ras Al Khaimah (P.S.C.)</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Account N°:</span> 0573646683001</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Swift Code:</span> NRAKAEAK</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">IBAN N°:</span> AE82 0400 0005 7364 6683 001</span></li>
              <li className="flex"><span className="w-5 text-center font-normal">o</span> <span><span className="font-bold">Remarks:</span></span></li>
            </ul>
            
            <div className="p-4 border border-black min-h-[90px] text-[12px] italic text-black bg-white">
              - CDC (100 % payment by cheque on delivery).
            </div>
          </div>

          {/* SIGNATURES */}
          <div className="mt-6 mb-4">
            <div className="relative border border-black flex flex-row h-28">
              <div className="w-1/2 border-r border-black flex flex-col">
                <div className="bg-[#07292A] text-white text-[11px] font-bold text-center p-1.5 border-b border-black">
                  Authorized Signatory
                </div>
                <div className="flex-1 flex flex-row items-center px-2 py-1 relative bg-white">
                  {invoice.authorizedBySignature && (
                     <img src={invoice.authorizedBySignature} alt="Signature" className="h-[4.5rem] w-[40%] object-contain mix-blend-multiply opacity-90" />
                  )}
                  {invoice.authorizedByName && (
                     <div className="flex-1 ml-2 flex flex-col justify-center">
                       <div className="text-[9px] font-bold text-slate-800 tracking-tight">Digitally signed by {invoice.authorizedByName}</div>
                       <div className="text-[8px] text-slate-600 mt-0.5">Date: {new Date(invoice.issuedAt).toLocaleDateString()}</div>
                     </div>
                  )}
                </div>
              </div>
              <div className="w-1/2 flex flex-col relative">
                <div className="bg-[#07292A] text-white text-[11px] font-bold text-center p-1.5 border-b border-black">
                  Company Stamp
                </div>
                <div className="flex-1 bg-white"></div>
                {/* PREMIUM STAMP OVERLAY */}
                <div className="absolute left-[20%] top-[40%] -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none flex items-center justify-center opacity-90">
                  <img src="/jsf-seal.png" alt="Jedar Steel Factory Seal" className="w-[115px] h-[115px] object-contain drop-shadow-sm" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BRANDED FOOTER IMAGE */}
      <div className="w-full border-t border-slate-200 print-document-footer">
        <img src="/tax-footer.png" alt="Jedar Steel Factory Tax Footer" className="w-full h-auto object-cover" />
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
