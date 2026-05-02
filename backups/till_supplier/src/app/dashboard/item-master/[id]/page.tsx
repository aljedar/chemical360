import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { ArrowLeft, Box, FileText, Settings, Cpu, Printer, Download } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PrintSpecsButton } from "@/components/item-master/print-specs-button"

export default async function ItemMasterDetailsPage({ params }: { params: { id: string } }) {
  const item = await prisma.itemMaster.findUnique({
    where: { id: params.id },
    include: {
      boqItems: { orderBy: { id: 'asc' } },
      operations: { orderBy: { stepNo: 'asc' } }
    }
  })

  if (!item) notFound()

  const materialCost = item.boqItems.reduce((acc, b) => acc + b.cost, 0)
  const operationCost = item.operations.reduce((acc, o) => acc + o.cost, 0)

  return (
    <div className="space-y-10 py-8 px-10 bg-slate-50/30 min-h-screen">
      {/* HEADER: Breadcrumbs & Actions */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/item-master">
            <Button variant="ghost" className="h-12 w-12 rounded-2xl bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all p-0">
               <ArrowLeft className="h-5 w-5 text-slate-400" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-black text-[#1D3534] tracking-tight">{item.itemCode}</h1>
            <p className="text-xs font-bold uppercase tracking-widest text-[#17686F] mt-1">Item Specification Dashboard</p>
          </div>
        </div>
        <div className="flex gap-4">
           {item.pdfUrl && (
             <a 
               href={item.pdfUrl.startsWith('http') || item.pdfUrl.startsWith('/api') ? item.pdfUrl : `/uploads/${item.pdfUrl}`}
               target="_blank"
               rel="noopener noreferrer"
               className="inline-flex items-center justify-center h-12 rounded-2xl bg-white border border-slate-100 shadow-sm text-[10px] font-black uppercase tracking-widest text-[#17686F] hover:bg-slate-50 gap-3 px-6 transition-all"
             >
               <FileText className="h-4 w-4" /> View Blueprint
             </a>
           )}
           <PrintSpecsButton />
        </div>
      </div>

      {/* ITEM MASTER DISPLAY (REF FIGURE 2) */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/40 overflow-hidden">
         {/* HEADER TABLE */}
         <div className="grid grid-cols-4 border-b border-slate-100">
            <div className="p-8 border-r border-slate-100">
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Item Code</span>
               <div className="flex items-center gap-3">
                  <span className="text-xl font-black text-[#1D3534] bg-[#17686F]/5 px-3 py-1 rounded-lg">{item.itemCode}</span>
                  {item.pdfUrl && <span className="text-[8px] font-black uppercase tracking-tighter bg-emerald-500 text-white px-2 py-0.5 rounded-md shadow-sm">PDF</span>}
               </div>
            </div>
            <div className="p-8 border-r border-slate-100">
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Drawing N°</span>
               <span className="text-xl font-black text-[#1D3534]">{item.drawingNo || "—"}</span>
            </div>
            <div className="p-8 border-r border-slate-100">
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">REV</span>
               <span className="text-xl font-black text-[#1D3534]">{item.revision}</span>
            </div>
            <div className="p-8">
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Description</span>
               <span className="text-xl font-black text-[#1D3534]">{item.description || "—"}</span>
            </div>
         </div>

         {/* BILL OF QUANTITY SECTION */}
         <div className="bg-[#F8F9FA]/50 px-10 py-8 border-b border-slate-100">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534] mb-6 flex items-center gap-3">
               <Box className="h-4 w-4 text-[#17686F]" /> Bill of Quantity
            </h3>
            <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white shadow-sm">
               <table className="w-full text-sm">
                  <thead>
                     <tr className="bg-slate-50 h-14 border-b border-slate-100">
                        <th className="text-left pl-8 text-[10px] font-black uppercase tracking-widest text-slate-400 w-24 text-center">Qty</th>
                        <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Raw Material Description</th>
                        <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Raw Material Cost (AED)</th>
                        <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Stock code</th>
                        <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pr-8">Additional Information</th>
                     </tr>
                  </thead>
                  <tbody>
                     {item.boqItems.map((boq) => (
                        <tr key={boq.id} className="h-16 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                           <td className="pl-8 font-black text-[#17686F] text-center">{boq.qty}</td>
                           <td className="font-bold text-[#1D3534]">{boq.materialDescription}</td>
                           <td className="font-bold text-[#1D3534]">{(boq.cost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                           <td className="font-black text-xs text-slate-400 uppercase tracking-widest">{boq.stockCode || "—"}</td>
                           <td className="text-slate-500 pr-8 uppercase font-bold text-[9px] tracking-tight">{boq.additionalInfo || "—"}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
            <div className="mt-6 flex justify-end">
               <div className="bg-[#17686F] text-white px-8 py-4 rounded-2xl flex items-center gap-6 shadow-xl shadow-[#17686F]/20">
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Material Cost (AED)</span>
                  <span className="text-2xl font-black tracking-tighter">{materialCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
               </div>
            </div>
         </div>

         {/* OPERATION LIST SECTION */}
         <div className="px-10 py-12">
            <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534] mb-6 flex items-center gap-3">
               <Settings className="h-4 w-4 text-[#17686F]" /> Item Operation List
            </h3>
            <div className="rounded-2xl border border-slate-100 overflow-hidden bg-white shadow-sm">
               <table className="w-full text-sm">
                  <thead>
                     <tr className="bg-slate-50 h-14 border-b border-slate-100">
                        <th className="text-left pl-8 text-[10px] font-black uppercase tracking-widest text-slate-400 w-24 text-center">Step N°</th>
                        <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400">Process</th>
                        <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pr-8">Process Details</th>
                     </tr>
                  </thead>
                  <tbody>
                     {item.operations.map((op) => (
                        <tr key={op.id} className="h-16 border-b border-slate-50 last:border-0 hover:bg-slate-50/50 transition-colors">
                           <td className="pl-8 font-black text-slate-400 text-center">{op.stepNo}</td>
                           <td className="font-black text-[#1D3534] uppercase tracking-tight">{op.process}</td>
                           <td className="text-[#1D3534] pr-8 font-medium">{op.processDetails || "—"}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         {/* FINAL TOTAL SECTION */}
         <div className="px-10 py-8 bg-[#1D3534] flex items-center justify-between">
            <div className="flex gap-4">
               <a href={`/dashboard/item-master/${params.id}/operation-list`} download className="inline-flex items-center justify-center whitespace-nowrap bg-white/5 border border-white/10 text-white hover:bg-white/10 h-12 rounded-xl text-[10px] font-black uppercase tracking-widest px-8 transition-colors">
                  <Download className="h-4 w-4 mr-3" /> Operation List (PDF)
               </a>
               <a href={`/dashboard/item-master/${params.id}/product-spec`} download className="inline-flex items-center justify-center whitespace-nowrap bg-white/5 border border-white/10 text-white hover:bg-white/10 h-12 rounded-xl text-[10px] font-black uppercase tracking-widest px-8 transition-colors">
                  <Download className="h-4 w-4 mr-3" /> Product Spec (PDF)
               </a>
            </div>
            <div className="flex items-center gap-10">
               <div className="text-right">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40 block">Total Manufacturing Valuation</span>
                  <div className="text-4xl font-black text-[#00E676] tracking-tighter leading-none mt-1">AED {(materialCost + operationCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
               </div>
            </div>
         </div>
      </div>
    </div>
  )
}
