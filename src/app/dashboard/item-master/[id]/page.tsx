import { ActivityTimeline } from "@/components/ui/ActivityTimeline"
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { ArrowLeft, FileText, ShoppingCart, Tag, Activity, History, Percent } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PrintSpecsButton } from "@/components/item-master/print-specs-button"

export default async function ItemMasterDetailsPage({ params }: { params: { id: string } }) {
  const item = await prisma.itemMaster.findUnique({
    where: { id: params.id },
    include: {
      purchaseOrderItems: {
        include: { purchaseOrder: { include: { supplier: true } } },
        orderBy: { purchaseOrder: { createdAt: 'desc' } },
        take: 10
      }
    }
  })

  if (!item) notFound()

  const quotationItems = await prisma.quotationItem.findMany({
    where: { itemCode: item.itemCode },
    include: {
      quotation: {
        include: { enquiry: { include: { client: true } } }
      }
    },
    orderBy: { quotation: { createdAt: 'desc' } },
    take: 10
  })

  const totalPurchasedQty = await prisma.purchaseOrderItem.aggregate({
    where: { itemMasterId: item.id },
    _sum: { qty: true }
  })

  const totalSoldQty = await prisma.quotationItem.aggregate({
    where: { itemCode: item.itemCode },
    _sum: { qty: true }
  })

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
           <Link href={`/dashboard/item-master/${item.id}/history`} className="inline-flex items-center justify-center h-12 rounded-2xl bg-white border border-slate-100 shadow-sm text-[10px] font-black uppercase tracking-widest text-[#17686F] hover:bg-slate-50 gap-3 px-6 transition-all">
              <History className="h-4 w-4" /> History
           </Link>
           {item.pdfUrl && (
             <a 
               href={item.pdfUrl.startsWith('http') || item.pdfUrl.startsWith('/api') ? item.pdfUrl : `/uploads/${item.pdfUrl}`}
               target="_blank"
               rel="noopener noreferrer"
               className="inline-flex items-center justify-center h-12 rounded-2xl bg-white border border-slate-100 shadow-sm text-[10px] font-black uppercase tracking-widest text-[#17686F] hover:bg-slate-50 gap-3 px-6 transition-all"
             >
               <FileText className="h-4 w-4" /> View PDF
             </a>
           )}
           <PrintSpecsButton />
        </div>
      </div>

      {/* ANALYTICS SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/20 flex items-center justify-between">
            <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Avg Purchase Cost</span>
                <span className="text-2xl font-black text-[#1D3534]">{(item.totalCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-sm text-slate-400">AED</span></span>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500">
                <ShoppingCart className="h-5 w-5" />
            </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/20 flex items-center justify-between">
            <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Target Selling Price</span>
                <span className="text-2xl font-black text-[#1D3534]">{(item.sellingPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-sm text-slate-400">AED</span></span>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500">
                <Tag className="h-5 w-5" />
            </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/20 flex items-center justify-between">
            <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Overhead (%)</span>
                <span className="text-2xl font-black text-[#1D3534]">
                    {item.overhead != null
                      ? Number(item.overhead).toFixed(1)
                      : item.totalCost && item.sellingPrice
                      ? (((item.sellingPrice - item.totalCost) / item.totalCost) * 100).toFixed(1)
                      : 0}%
                </span>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-blue-50 flex items-center justify-center text-blue-600">
                <Percent className="h-5 w-5" />
            </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-xl shadow-slate-200/20 flex items-center justify-between">
            <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block mb-2">Market Margin</span>
                <span className="text-2xl font-black text-[#1D3534]">
                    {item.totalCost && item.sellingPrice ? (((item.sellingPrice - item.totalCost) / item.sellingPrice) * 100).toFixed(1) : 0}%
                </span>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
                <Activity className="h-5 w-5" />
            </div>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-8">
        {/* INPUT DETAILS SECTION */}
        <div className="col-span-4 space-y-6">
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 p-8">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534] mb-8">Input Details</h3>
                <div className="space-y-6">
                    <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Family / Category</span>
                        <span className="text-sm font-bold text-[#1D3534]">{item.family || "—"} / {item.category || "—"}</span>
                    </div>
                    <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Description</span>
                        <span className="text-sm font-bold text-[#1D3534]">{item.description || "—"}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Unit</span>
                            <span className="text-sm font-bold text-[#1D3534]">{item.unit || "—"}</span>
                        </div>
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Type</span>
                            <span className="text-sm font-bold text-[#1D3534]">{item.type || "—"}</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Grade</span>
                            <span className="text-sm font-bold text-[#1D3534]">{item.grade || "—"}</span>
                        </div>
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Thickness</span>
                            <span className="text-sm font-bold text-[#1D3534]">{item.thickness || "—"}</span>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Standard</span>
                            <span className="text-sm font-bold text-[#1D3534]">{item.standard || "—"}</span>
                        </div>
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Sellable</span>
                            <span className="text-sm font-bold text-[#1D3534]">{item.isNonSellable ? "No" : "Yes"}</span>
                        </div>
                    </div>
                    <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Estimated Lead Time</span>
                        <span className="text-sm font-bold text-[#17686F]">{item.leadTime || "—"}</span>
                    </div>
                    <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Remarks / Notes</span>
                        <span className="text-xs font-bold text-slate-600 block bg-slate-50 p-3 rounded-xl border border-slate-100 whitespace-pre-wrap">{item.remarks || "No remarks"}</span>
                    </div>
                    <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                        <div>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Total Purchased</span>
                            <span className="text-sm font-bold text-[#1D3534]">{totalPurchasedQty._sum.qty || 0}</span>
                        </div>
                        <div className="text-right">
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Total Sold</span>
                            <span className="text-sm font-bold text-[#1D3534]">{totalSoldQty._sum.qty || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        {/* RECENT PURCHASES & SELLING SECTION */}
        <div className="col-span-8 space-y-8">
            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534] flex items-center gap-3">
                        <ShoppingCart className="h-4 w-4 text-[#17686F]" /> Recent Purchases
                    </h3>
                </div>
                <div className="px-8 pb-8">
                    {item.purchaseOrderItems.length > 0 ? (
                        <table className="w-full text-sm mt-4">
                            <thead>
                                <tr className="border-b border-slate-100">
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Date</th>
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">PO Number</th>
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Supplier</th>
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Qty</th>
                                    <th className="text-right text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Unit Cost</th>
                                </tr>
                            </thead>
                            <tbody>
                                {item.purchaseOrderItems.map(poi => (
                                    <tr key={poi.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                                        <td className="py-4 font-bold text-slate-500">{poi.purchaseOrder.createdAt.toLocaleDateString()}</td>
                                        <td className="py-4 font-black text-[#17686F]">{poi.purchaseOrder.poNumber}</td>
                                        <td className="py-4 font-bold text-[#1D3534]">{poi.purchaseOrder.supplier?.name || "—"}</td>
                                        <td className="py-4 font-bold text-[#1D3534]">{poi.qty}</td>
                                        <td className="py-4 font-bold text-[#1D3534] text-right">{poi.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="py-12 text-center">
                            <p className="text-sm font-bold text-slate-400">No recent purchases found.</p>
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden">
                <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xs font-black uppercase tracking-[0.2em] text-[#1D3534] flex items-center gap-3">
                        <Tag className="h-4 w-4 text-[#17686F]" /> Recent Selling
                    </h3>
                </div>
                <div className="px-8 pb-8">
                    {quotationItems.length > 0 ? (
                        <table className="w-full text-sm mt-4">
                            <thead>
                                <tr className="border-b border-slate-100">
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Date</th>
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Enquiry Ref</th>
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Client</th>
                                    <th className="text-left text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Qty</th>
                                    <th className="text-right text-[10px] font-black uppercase tracking-widest text-slate-400 pb-4">Unit Price</th>
                                </tr>
                            </thead>
                            <tbody>
                                {quotationItems.map(qi => (
                                    <tr key={qi.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
                                        <td className="py-4 font-bold text-slate-500">{qi.quotation.createdAt.toLocaleDateString()}</td>
                                        <td className="py-4 font-black text-[#17686F]">{qi.quotation.enquiry.enquiryNumber}</td>
                                        <td className="py-4 font-bold text-[#1D3534]">{qi.quotation.enquiry.client.name}</td>
                                        <td className="py-4 font-bold text-[#1D3534]">{qi.qty}</td>
                                        <td className="py-4 font-bold text-[#1D3534] text-right">{qi.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    ) : (
                        <div className="py-12 text-center">
                            <p className="text-sm font-bold text-slate-400">No recent sales found.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Activity Timeline */}
        <div className="mt-8">
          <ActivityTimeline entityId={item.id} />
        </div>
      </div>
    </div>
  )
}
