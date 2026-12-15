"use client"

import { Printer, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { formatDate } from "@/lib/utils"

export function DeliveryNoteView({ deliveryOrder }: { deliveryOrder: any }) {
  const client = deliveryOrder.jobOrder?.client || deliveryOrder.jobOrder?.quotation?.enquiry?.client
  
  const items = (deliveryOrder.items || []).map((i: any) => {
    // Total previously delivered for this JobOrderItem across all DOs
    const totalDelivered = (i.jobOrderItem?.deliveryItems || []).reduce((sum: number, di: any) => sum + di.qtyDelivered, 0)
    
    return {
        description: i.jobOrderItem?.itemMaster?.description || i.jobOrderItem?.description || "N/A",
        unit: i.jobOrderItem?.itemMaster?.unit || "PCS",
        purchasedQty: i.jobOrderItem?.quantity || 0,
        deliveredQty: i.qtyDelivered || 0,
        balance: Math.max(0, (i.jobOrderItem?.quantity || 0) - totalDelivered)
    }
  })

  return (
    <div className="bg-white pb-12 shadow-2xl rounded-[2rem] max-w-4xl mx-auto border border-slate-100 font-sans text-slate-900 print-document print:shadow-none print:border-0 print:p-0 overflow-hidden relative">
      {/* HEADER BANNER */}
      <img src="/do-header.png" className="w-full object-cover mb-6" alt="Delivery Note Header" />

      <div className="px-12">
        {/* HEADER SECTION */}
        <div className="flex gap-4 mb-8">
          {/* Left Table */}
          <table className="w-1/2 border-collapse border border-black">
            <tbody className="text-[11px]">
              <tr className="bg-[#093638] text-white">
                <td className="p-2 border border-black font-bold w-1/3 text-center">Delivered to</td>
                <td className="p-2 border border-black font-black text-center">{client?.name || "N/A"}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">TRN N°</td>
                <td className="p-2 border border-black text-center">{client?.trn || "N/A"}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">Address</td>
                <td className="p-2 border border-black text-center text-[9px]">{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">E-mail</td>
                <td className="p-2 border border-black text-center">{client?.email || "N/A"}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">Phone Number</td>
                <td className="p-2 border border-black text-center">{client?.phone || "N/A"}</td>
              </tr>
            </tbody>
          </table>

          {/* Right Table */}
          <table className="w-1/2 border-collapse border border-black">
            <tbody className="text-[11px]">
              <tr className="bg-[#093638] text-white">
                <td className="p-2 border border-black font-bold w-[40%] text-center">Delivery Order N°</td>
                <td className="p-2 border border-black font-black text-center w-[40%]">{deliveryOrder.doNumber.split(" REV")[0].replace(/-/g, "/")}</td>
                <td className="p-2 border border-black font-bold text-center w-[20%]">REV{deliveryOrder.revision || 0}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">Date of Issue</td>
                <td colSpan={2} className="p-2 border border-black text-center">
                  {formatDate(deliveryOrder.date)}
                </td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">LPO N°</td>
                <td colSpan={2} className="p-2 border border-black text-center">{deliveryOrder.jobOrder?.clientPurchaseOrder || "N/A"}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">Job Order N°</td>
                <td colSpan={2} className="p-2 border border-black text-center">{deliveryOrder.jobOrder?.jobOrderNumber || "N/A"}</td>
              </tr>
              <tr>
                <td className="p-2 border border-black font-bold text-center">Place of Delivery</td>
                <td colSpan={2} className="p-2 border border-black text-center text-[9px]">{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* ITEMS TABLE */}
        <table className="w-full border-collapse border border-black mb-8">
          <thead className="bg-[#093638] text-white text-[10px] font-bold">
            <tr>
              <th className="p-3 border border-black text-center w-16">Item N°</th>
              <th className="p-3 border border-black text-center">Item Description</th>
              <th className="p-3 border border-black text-center w-20">Unit</th>
              <th className="p-3 border border-black text-center w-32">Purchased Quantity</th>
              <th className="p-3 border border-black text-center w-32">Quantity Delivered</th>
              <th className="p-3 border border-black text-center w-24">Balance</th>
            </tr>
          </thead>
          <tbody className="text-[11px] text-slate-800">
            {items.map((item: any, idx: number) => (
              <tr key={idx} className="h-10 text-center">
                <td className="p-3 border border-black text-center">{idx + 1}</td>
                <td className="p-3 border border-black text-center">{item.description}</td>
                <td className="p-3 border border-black text-center">{item.unit}</td>
                <td className="p-3 border border-black text-center">{item.purchasedQty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="p-3 border border-black text-center">{item.deliveredQty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td className="p-3 border border-black text-center">{item.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* TERMS AND CONDITIONS */}
        <div className="mb-8">
          <h3 className="text-[12px] font-bold text-center tracking-[0.1em] mb-4">TERMS AND CONDITIONS</h3>
          <div className="text-[10px] space-y-2 px-2">
            <p><span className="font-bold">o Inspection of Receipt:</span> All goods must be inspected upon delivery. Any visible damage, missing items, or discrepancies must be reported to RCC in writing within 48 hours. Claims submitted beyond this period may not be accepted.</p>
            <p><span className="font-bold">o Retention of Title:</span> All goods remain the property of RCC until full payment is received, notwithstanding delivery and acceptance by the client.</p>
            <p><span className="font-bold">o Packaging and Handling:</span> Goods are packed with due care. RCC is not liable for damage occurring after handover to the transporter or during client unloading, unless otherwise agreed in writing.</p>
            <p><span className="font-bold">o Acceptance of Delivery:</span> The recipient's signature confirms receipt of goods in stated quantity and apparent good condition.</p>
            <p><span className="font-bold">o Jurisdiction:</span> All deliveries are subject to the governing law and jurisdiction stated in the commercial contract or quotation.</p>
            <p><span className="font-bold">o Remarks:</span></p>
          </div>
          <div className="border border-black min-h-[80px] p-2 mt-2 text-[10px]">
            {deliveryOrder.remarks || ""}
          </div>
        </div>

        {/* FOOTER / SIGNATURES */}
        <div className="grid grid-cols-2 gap-8 mb-24">
          <div className="border border-black flex flex-col min-h-[7rem] relative">
            <div className="bg-[#093638] text-white text-[10px] font-bold text-center py-1 border-b border-black">
              Authorized Signatory
            </div>
            <div className="flex-1 flex flex-row items-center px-2 py-1 relative bg-white">
              {deliveryOrder.authorizedBySignature && (
                 <img src={deliveryOrder.authorizedBySignature} alt="Signature" className="h-[4.5rem] w-[40%] object-contain mix-blend-multiply opacity-90" />
              )}
              {deliveryOrder.authorizedByName && (
                 <div className="flex-1 ml-2 flex flex-col justify-center">
                   <div className="text-[9px] font-bold text-slate-800 tracking-tight">Digitally signed by {deliveryOrder.authorizedByName}</div>
                   <div className="text-[7.5px] text-slate-400 mt-1">Date: {formatSignatureDate(new Date())}</div>
                 </div>
              )}
            </div>
          </div>
          <div className="border border-black flex flex-col min-h-[7rem] relative">
            <div className="bg-[#093638] text-white text-[10px] font-bold text-center py-1 border-b border-black">
              Client's Full Name, Date & Signature / Stamp
            </div>
            <div className="flex-1 bg-white"></div>
          </div>
        </div>

      </div>

      {/* FOOTER BANNER */}
      <div className="w-full print-document-footer">
        <img src="/do-footer.png" className="w-full object-cover" alt="Delivery Note Footer" />
      </div>

      {/* DOWNLOAD BUTTON */}
      <div className="px-12 mt-8 mb-4 flex justify-end print:hidden">
        <a 
          href={`/dashboard/delivery-orders/${deliveryOrder.id}/pdf`}
          download={`DeliveryNote-${(deliveryOrder.doNumber || "DO").replace(/[/\\?%*:|"<>]/g, "-")}.pdf`}
          className="rounded-xl bg-[#093638] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-12 px-8 flex items-center shadow-xl shadow-[#093638]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
            <Printer className="h-4 w-4" /> Download PDF Delivery Note
        </a>
      </div>
    </div>
  )
}

