"use client"

import { Printer, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"

export function DeliveryNoteView({ deliveryOrder }: { deliveryOrder: any }) {
  const client = deliveryOrder.jobOrder?.quotation?.enquiry?.client
  
  const items = deliveryOrder.items.map((i: any) => {
    // Total previously delivered for this JobOrderItem across all DOs
    const totalDelivered = (i.jobOrderItem.deliveryItems || []).reduce((sum: number, di: any) => sum + di.qtyDelivered, 0)
    
    return {
        description: i.jobOrderItem.itemMaster.description,
        unit: i.jobOrderItem.itemMaster.unit || "PCS",
        purchasedQty: i.jobOrderItem.quantity,
        deliveredQty: i.qtyDelivered,
        balance: Math.max(0, i.jobOrderItem.quantity - totalDelivered)
    }
  })

  return (
    <div className="bg-white p-12 shadow-2xl rounded-[2rem] max-w-4xl mx-auto border border-slate-100 font-sans text-slate-900 print:shadow-none print:border-0 print:p-0">
      {/* TITLE */}
      <h1 className="text-4xl font-black text-[#17686F] text-center uppercase tracking-[0.5em] mb-12">Delivery Note</h1>

      {/* HEADER SECTION */}
      <div className="flex justify-between items-start mb-12">
        <div className="space-y-4">
          <div className="bg-[#17686F] px-4 py-2 rounded-lg inline-block">
             <span className="text-white font-black text-sm uppercase tracking-widest">Delivered to</span>
          </div>
          <div className="pl-2 space-y-1">
            <p className="font-black text-lg uppercase tracking-tight">{client?.name}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">TRN N°: {client?.trn || "N/A"}</p>
            <p className="text-[10px] font-medium text-slate-500 max-w-xs leading-relaxed">{client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398"}</p>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{client?.email}</p>
            <p className="text-[10px] font-bold text-slate-400 tracking-widest">{client?.phone}</p>
          </div>
        </div>

        <div className="w-80">
           <table className="w-full border-collapse border border-slate-200">
             <tbody className="text-[10px] font-bold text-slate-600 uppercase tracking-tight">
               <tr>
                 <td className="p-2 border border-slate-200 bg-[#17686F] text-white">Deliver Order N°</td>
                 <td className="p-2 border border-slate-200 text-right">{deliveryOrder.doNumber}</td>
                 <td className="p-2 border border-slate-200 text-right">REV0</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Date of Issue</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">{new Date(deliveryOrder.date).toLocaleDateString()}</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">LPO N°</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">{deliveryOrder.jobOrder?.clientPurchaseOrder || "N/A"}</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Job Order N°</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right">JO-{deliveryOrder.jobOrderId.slice(0, 8).toUpperCase()}</td>
               </tr>
               <tr>
                 <td className="p-2 border border-slate-200 bg-slate-50">Place of Delivery</td>
                 <td colSpan={2} className="p-2 border border-slate-200 text-right text-[8px] leading-tight italic">Umm Dera - Emirate of Umm Al Quwain</td>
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
            <th className="p-3 border border-slate-300 text-right w-28">Purchased Quantity</th>
            <th className="p-3 border border-slate-300 text-right w-28">Quantity Delivered</th>
            <th className="p-3 border border-slate-300 text-right w-20">Balance</th>
          </tr>
        </thead>
        <tbody className="text-[10px] font-bold text-slate-700 uppercase tracking-tight">
          {items.map((item: any, idx: number) => (
            <tr key={idx} className="h-10">
              <td className="p-3 border border-slate-200 text-center">{idx + 1}</td>
              <td className="p-3 border border-slate-200">{item.description}</td>
              <td className="p-3 border border-slate-200 text-center">{item.unit}</td>
              <td className="p-3 border border-slate-200 text-right">{item.purchasedQty.toLocaleString()}</td>
              <td className="p-3 border border-slate-200 text-right text-[#17686F]">{item.deliveredQty.toLocaleString()}</td>
              <td className="p-3 border border-slate-200 text-right font-black">{item.balance.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* TERMS AND CONDITIONS */}
      <div className="mt-8 space-y-4">
        <p className="text-[11px] font-black uppercase tracking-[0.4em] text-[#17686F] text-center">Terms and Conditions</p>
        <div className="text-[9px] text-slate-500 space-y-2 list-none p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
           <li>• <span className="font-black text-slate-900 uppercase tracking-tighter">Inspection of Receipt:</span> All goods must be inspected upon delivery. Any visible damage, missing items, or discrepancies must be reported to JSF in writing within 48 hours.</li>
           <li>• <span className="font-black text-slate-900 uppercase tracking-tighter">Retention of Title:</span> All goods remain the property of JSF until full payment is received, notwithstanding delivery and acceptance by the client.</li>
           <li>• <span className="font-black text-slate-900 uppercase tracking-tighter">Packaging and Handling:</span> Goods are packed with due care. JSF is not liable for damage occurring after handover to the transporter or during client unloading.</li>
           <li>• <span className="font-black text-slate-900 uppercase tracking-tighter">Acceptance of Delivery:</span> The recipient&apos;s signature confirms receipt of goods in stated quantity and apparent good condition.</li>
        </div>
      </div>

      {/* FOOTER / SIGNATURES */}
      <div className="grid grid-cols-2 gap-8 mt-12">
        <div className="border border-slate-200 rounded-[2rem] flex flex-col items-center justify-end p-6 h-40 bg-slate-50/50">
          <div className="h-px w-full bg-slate-200 mb-2" />
          <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Prepared by</span>
        </div>
        <div className="border border-slate-200 rounded-[2rem] flex flex-col items-center justify-end p-6 h-40">
          <div className="h-px w-full bg-slate-200 mb-2" />
          <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Client&apos;s Full Name, Date & Signature</span>
        </div>
      </div>

      <div className="mt-12 flex justify-end print:hidden">
        <a 
          href={`/dashboard/delivery-orders/${deliveryOrder.id}/pdf`}
          download
          className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-12 px-8 flex items-center shadow-xl shadow-[#17686F]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
            <Printer className="h-4 w-4" /> Download PDF Delivery Note
        </a>
      </div>
    </div>
  )
}
