"use client"

import * as React from "react"
import Link from "next/link"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  Activity, 
  TrendingDown, 
  TrendingUp, 
  Users, 
  Package, 
  DollarSign,
  History,
  ExternalLink,
  Loader2,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  X,
  FileText,
  Download,
  FileDown,
  RefreshCw
} from "lucide-react"
import { getMaterialIntelligence } from "@/app/actions/inventory"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { jsPDF } from "jspdf"
import autoTable from "jspdf-autotable"

interface MaterialIntelligenceHubProps {
  itemId: string | null
  onClose: () => void
}

export function MaterialIntelligenceHub({ itemId, onClose }: MaterialIntelligenceHubProps) {
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(false)
  const [activeTab, setActiveTab] = React.useState<"analytics" | "batches">("analytics")
  const [reportStartDate, setReportStartDate] = React.useState("")
  const [reportEndDate, setReportEndDate] = React.useState("")

  React.useEffect(() => {
    if (itemId) {
      loadData(itemId)
    }
  }, [itemId])

  const loadData = async (id: string) => {
    setLoading(true)
    try {
      const result = await getMaterialIntelligence(id)
      setData(result)
    } catch (error) {
      console.error("Failed to load intelligence data:", error)
    } finally {
      setLoading(false)
    }
  }

  if (!itemId) return null

  const downloadReport = () => {
    if (!data) return
    
    try {
      const doc = new jsPDF()
      const title = data.item.description || "Material Intelligence Report"
      const code = data.item.itemCode || data.item.code
    
    // Header
    doc.setFillColor(23, 104, 111) // #17686F
    doc.rect(0, 0, 210, 40, "F")
    
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(24)
    doc.setFont("helvetica", "bold")
    doc.text("CHEMICAL 360 INTELLIGENCE REPORT", 15, 20)
    
    doc.setFontSize(10)
    doc.setFont("helvetica", "normal")
    doc.text(`MATERIAL: ${title} (${code})`, 15, 30)
    doc.text(`GENERATED ON: ${format(new Date(), "dd MMM yyyy HH:mm")}`, 150, 30)
    
    // Stats Section
    doc.setTextColor(23, 104, 111)
    doc.setFontSize(14)
    doc.text("PURCHASE ANALYTICS", 15, 55)
    
    const statsData = [
      ["Average Purchase Price", `AED ${data.purchaseStats.avgPrice.toFixed(2)}`],
      ["Lowest Price Secured", `AED ${data.purchaseStats.minPrice.toFixed(2)}`],
      ["Total Quantity Procured", `${data.purchaseStats.totalQtyProcured} ${data.item.unit}`],
      ["Active Supplier Partners", `${data.supplierNetwork.length} Suppliers`],
      ["Market Position (Last Price)", `AED ${data.purchaseStats.lastPrice.toFixed(2)}`]
    ]
    
    autoTable(doc, {
      startY: 60,
      head: [["Metric", "Value"]],
      body: statsData,
      theme: "striped",
      headStyles: { fillColor: [23, 104, 111] }
    })
    
    // Supplier Benchmarks
    doc.text("SUPPLIER BENCHMARKS", 15, (doc as any).lastAutoTable.finalY + 15)
    
    const supplierData = data.supplierNetwork.map((s: any) => [
      s.name,
      s.code,
      `AED ${s.avgPrice.toFixed(2)}`,
      `${s.totalQty} ${data.item.unit}`
    ])
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [["Supplier", "ID", "Avg Price", "Volume"]],
      body: supplierData,
      theme: "grid",
      headStyles: { fillColor: [23, 104, 111] }
    })
    
    // Transaction History
    doc.text("INTELLIGENCE TIMELINE", 15, (doc as any).lastAutoTable.finalY + 15)
    
    const historyData = data.history.map((h: any) => [
      format(new Date(h.date), "dd MMM yyyy"),
      h.type.replace("_", " "),
      h.ref,
      `${h.qty > 0 ? "+" : ""}${h.qty} ${data.item.unit}`,
      h.price > 0 ? `AED ${h.price.toFixed(2)}` : "-"
    ])
    
    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 20,
      head: [["Date", "Event", "Reference", "Qty", "Price"]],
      body: historyData,
      theme: "striped",
      headStyles: { fillColor: [23, 104, 111] }
    })
    
    // Save the PDF
    doc.save(`${code}_Intelligence_Report.pdf`)
    } catch (error) {
      console.error("PDF Generation Error:", error)
      alert("Failed to generate PDF. Please check the console for details.")
    }
  }

  return (
    <Dialog open={!!itemId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col gap-0 p-0 bg-[#FBFCFD] rounded-[2.5rem] border-none shadow-2xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Material Intelligence Hub</DialogTitle>
          <DialogDescription>Comprehensive procurement history and supplier analysis</DialogDescription>
        </DialogHeader>

        <div className="bg-[#1D3534] p-8 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-[#17686F] flex items-center justify-center shadow-lg shadow-[#17686F]/20">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant="outline" className="bg-white/10 text-white border-white/20 font-mono text-[10px]">
                  {data?.item?.code || "LOADING..."}
                </Badge>
                <span className="text-white/40 font-bold text-[9px] uppercase tracking-widest">/ Intelligence Hub</span>
              </div>
              <h2 className="text-xl font-black tracking-tight uppercase leading-none">
                {data?.item?.description || "Loading material insights..."}
              </h2>
            </div>
          </div>
          {data?.item && (
            <div className="flex items-center gap-4 mr-8">
               <div className="hidden md:flex bg-white/10 rounded-xl p-1">
                 <button onClick={() => setActiveTab('analytics')} className={cn("px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", activeTab === 'analytics' ? 'bg-white text-[#1D3534]' : 'text-white/60 hover:text-white')}>Analytics</button>
                 <button onClick={() => setActiveTab('batches')} className={cn("px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all", activeTab === 'batches' ? 'bg-white text-[#1D3534]' : 'text-white/60 hover:text-white')}>Batch Report</button>
               </div>
               <button 
                onClick={() => downloadReport()}
                disabled={loading}
                className="hidden md:flex items-center gap-2 bg-[#17686F] hover:bg-[#1D3534] border border-white/10 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all text-white shadow-lg disabled:opacity-50"
              >
                <FileDown className="h-3 w-3" />
                Download
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20 bg-white">
            <Loader2 className="h-10 w-10 animate-spin text-[#17686F] mb-4" />
            <p className="text-slate-400 font-black uppercase tracking-widest text-[10px] animate-pulse">Aggregating historical data points...</p>
          </div>
        ) : data ? (
          <ScrollArea className="flex-1 p-8 bg-[#FBFCFD]">
            {activeTab === 'analytics' ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              {/* STATS CARDS */}
              <Card className="p-6 bg-white border-slate-100 shadow-sm space-y-4 rounded-3xl group hover:border-[#17686F]/20 transition-all">
                <div className="flex items-center justify-between">
                  <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <div className="flex items-center gap-1 text-[9px] text-emerald-600 font-black bg-emerald-50 px-2 py-0.5 rounded-lg uppercase">
                    Best: {data.purchaseStats.minPrice}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Avg. Purchase Price</p>
                  <div className="text-xl font-black text-slate-900 tracking-tighter">
                    AED {data.purchaseStats.avgPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </div>
                </div>
              </Card>

              <Card className="p-6 bg-white border-slate-100 shadow-sm space-y-4 rounded-3xl group hover:border-[#17686F]/20 transition-all">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Package className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Procured</p>
                  <div className="text-xl font-black text-slate-900 tracking-tighter">
                    {data.purchaseStats.totalQtyProcured} <span className="text-xs font-bold text-slate-300 uppercase">{data.item.unit}</span>
                  </div>
                  <p className="text-[8px] font-bold text-slate-400 uppercase">Across {data.purchaseStats.poCount} Orders</p>
                </div>
              </Card>

              <Card className="p-6 bg-white border-slate-100 shadow-sm space-y-4 rounded-3xl group hover:border-[#17686F]/20 transition-all">
                <div className="h-8 w-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <Users className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Supplier Network</p>
                  <div className="text-xl font-black text-slate-900 tracking-tighter">
                    {data.supplierNetwork.length} <span className="text-xs font-bold text-slate-300 uppercase">Partners</span>
                  </div>
                  <Badge variant="outline" className="border-amber-100 bg-amber-50 text-amber-600 text-[8px] font-black px-2 uppercase">Active Ecosystem</Badge>
                </div>
              </Card>

              <Card className="p-6 bg-white border-slate-100 shadow-sm space-y-4 rounded-3xl group hover:border-[#17686F]/20 transition-all">
                <div className="flex items-center justify-between">
                  <div className={cn(
                    "h-8 w-8 rounded-xl flex items-center justify-center",
                    data.purchaseStats.lastPrice <= data.purchaseStats.avgPrice ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                  )}>
                    {data.purchaseStats.lastPrice <= data.purchaseStats.avgPrice ? (
                      <TrendingDown className="h-4 w-4" />
                    ) : (
                      <TrendingUp className="h-4 w-4" />
                    )}
                  </div>
                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Last Buy</div>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Market Position</p>
                  <div className={cn(
                    "text-xl font-black tracking-tighter",
                    data.purchaseStats.lastPrice <= data.purchaseStats.avgPrice ? "text-emerald-600" : "text-amber-600"
                  )}>
                    AED {data.purchaseStats.lastPrice.toLocaleString()}
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* SUPPLIER NETWORK */}
              <div className="lg:col-span-1 space-y-6">
                <div className="flex items-center gap-3 px-2">
                  <div className="h-1 w-8 bg-[#17686F] rounded-full" />
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Supplier Benchmarks</h3>
                </div>
                <div className="space-y-4">
                  {data.supplierNetwork.map((supplier: any, idx: number) => (
                    <div 
                      key={supplier.id} 
                      className="p-6 bg-white border border-slate-100 rounded-[2rem] shadow-sm relative overflow-hidden group hover:border-[#17686F]/30 transition-all"
                    >
                      {idx === 0 && (
                        <div className="absolute top-0 right-0 bg-[#17686F] text-white text-[8px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-tighter shadow-lg">
                          Best Price
                        </div>
                      )}
                      <div className="space-y-1">
                        <div className="text-[11px] font-black text-[#1D3534] uppercase tracking-tight">{supplier.name}</div>
                        <div className="text-[9px] text-slate-400 font-bold uppercase tracking-widest">{supplier.code}</div>
                      </div>
                      <div className="mt-6 flex items-end justify-between border-t border-slate-50 pt-4">
                        <div className="space-y-0.5">
                          <div className="text-[8px] text-slate-400 uppercase font-black tracking-widest">Avg Price</div>
                          <div className="text-base font-black text-[#17686F] tracking-tighter">AED {supplier.avgPrice.toFixed(2)}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-[8px] text-slate-400 uppercase font-black tracking-widest">Volume</div>
                          <div className="text-base font-black text-slate-900 tracking-tighter">{supplier.totalQty} <span className="text-[9px] font-bold text-slate-300 uppercase">{data.item.unit}</span></div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* TRANSACTION TIMELINE */}
              <div className="lg:col-span-2 space-y-6">
                <div className="flex items-center gap-3 px-2">
                  <div className="h-1 w-8 bg-[#17686F] rounded-full" />
                  <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Intelligence Timeline</h3>
                </div>
                <div className="bg-white border border-slate-100 rounded-[2.5rem] shadow-sm overflow-hidden">
                  <div className="divide-y divide-slate-50">
                    {data.history.map((log: any, idx: number) => (
                      <div key={idx} className="p-6 hover:bg-slate-50/50 transition-colors group">
                        <div className="flex items-start justify-between gap-6">
                          <div className="flex items-start gap-4">
                            <div className={cn(
                              "h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm",
                              log.type === 'PO_ISSUED' ? "bg-blue-50 text-blue-600" :
                              log.type === 'GRN' ? "bg-emerald-50 text-emerald-600" :
                              log.type === 'MIN' ? "bg-rose-50 text-rose-600" :
                              "bg-amber-50 text-amber-600"
                            )}>
                              {log.type === 'PO_ISSUED' ? <Package className="h-5 w-5" /> : 
                               log.type === 'GRN' ? <ArrowUpRight className="h-5 w-5" /> : 
                               log.type === 'MIN' ? <ArrowDownRight className="h-5 w-5" /> : 
                               <RefreshCw className="h-4 w-4" />}
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center gap-3">
                                <span className={cn(
                                  "text-[9px] font-black px-2 py-0.5 rounded-lg uppercase tracking-tighter border",
                                  log.type === 'PO_ISSUED' ? "bg-blue-50 text-blue-700 border-blue-100" :
                                  log.type === 'GRN' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                                  log.type === 'MIN' ? "bg-rose-50 text-rose-700 border-rose-100" :
                                  "bg-amber-50 text-amber-700 border-amber-100"
                                )}>
                                  {log.type.replace('_', ' ')}
                                </span>
                                <span className="text-[10px] font-black text-slate-400 tracking-widest uppercase">
                                  {log.id || log.docId ? (
                                    <Link 
                                      href={
                                        log.type === 'PO_ISSUED' ? `/dashboard/procurement/${log.id}` :
                                        log.type === 'GRN' ? `/dashboard/procurement/grn/${log.docId}` :
                                        `/dashboard/stock/audit?q=${log.ref}`
                                      }
                                      className="hover:text-[#17686F] underline decoration-dotted underline-offset-4 transition-colors"
                                    >
                                      #{log.ref}
                                    </Link>
                                  ) : (
                                    `#${log.ref}`
                                  )}
                                </span>
                              </div>
                              <div className="text-sm font-black text-slate-900 tracking-tight leading-tight mt-1">
                                {log.type === 'PO_ISSUED' ? (
                                  <>Procured from <span className="text-[#17686F]">{log.entity}</span></>
                                ) : log.type === 'GRN' ? (
                                  <>Received into registry {log.batch && <span className="text-slate-400 font-bold tracking-widest text-[10px]">/ BATCH: {log.batch}</span>}</>
                                ) : log.type === 'MIN' ? (
                                  <>Released for Material Issue</>
                                ) : (
                                  <>Inventory Balance Adjustment</>
                                )}
                              </div>
                              {log.remarks && <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tight italic mt-1">{log.remarks}</p>}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={cn(
                              "text-base font-black tracking-tighter",
                              log.qty > 0 ? "text-emerald-600" : "text-rose-600"
                            )}>
                              {log.qty > 0 ? '+' : ''}{log.qty} <span className="text-[9px] font-bold text-slate-300 uppercase">{data.item.unit}</span>
                            </div>
                            <div className="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">
                              {format(new Date(log.date), 'dd MMM yyyy')}
                            </div>
                            {log.price > 0 && (
                              <div className="text-[10px] font-black text-[#1D3534] mt-2 bg-slate-100 px-2 py-0.5 rounded-lg inline-block">
                                AED {log.price.toFixed(2)}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            </>
            ) : (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-3xl border border-slate-100 flex items-end gap-4 shadow-sm">
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Start Date</label>
                     <input type="date" className="h-10 px-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-slate-50 outline-none focus:border-[#17686F]" value={reportStartDate} onChange={e => setReportStartDate(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">End Date</label>
                     <input type="date" className="h-10 px-3 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 bg-slate-50 outline-none focus:border-[#17686F]" value={reportEndDate} onChange={e => setReportEndDate(e.target.value)} />
                  </div>
                  <button className="h-10 px-6 rounded-xl bg-[#17686F] text-white font-black text-[10px] uppercase tracking-widest hover:bg-[#1D3534] transition-all ml-auto">Generate Report</button>
                </div>

                <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-100">
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Batch ID</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Movement Ref</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Supplier / Job</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Qty In</th>
                        <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Qty Out</th>
                        <th className="px-6 py-4 text-[10px] font-black text-[#17686F] uppercase tracking-widest text-right">Balance</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(() => {
                        let runningBalance = 0;
                        const movementLogs = data.history.filter((h: any) => ['GRN', 'MIN', 'ADJUSTMENT'].includes(h.type));
                        const chronHistory = [...movementLogs].sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
                        
                        const rows = chronHistory.map((h: any) => {
                          runningBalance += h.qty;
                          return { ...h, balance: runningBalance };
                        });

                        const filteredRows = rows.filter((h: any) => {
                          if (reportStartDate && new Date(h.date) < new Date(reportStartDate)) return false;
                          if (reportEndDate && new Date(h.date) > new Date(reportEndDate)) return false;
                          return true;
                        }).reverse();

                        if (filteredRows.length === 0) {
                           return <tr><td colSpan={7} className="text-center py-12 text-slate-400 font-bold text-[10px] uppercase tracking-widest">No movements found in selected date range</td></tr>
                        }

                        return filteredRows.map((h: any, i: number) => (
                          <tr key={i} className="border-b border-slate-50 hover:bg-slate-50/50 transition-all">
                            <td className="px-6 py-4 text-xs font-bold text-slate-700">{format(new Date(h.date), "dd/MM/yyyy")}</td>
                            <td className="px-6 py-4 text-xs font-black text-[#17686F]">{h.batch || '-'}</td>
                            <td className="px-6 py-4 text-xs font-bold text-slate-500">{h.ref}</td>
                            <td className="px-6 py-4 text-xs font-bold text-slate-500">{h.supplierJob || '-'}</td>
                            <td className="px-6 py-4 text-xs font-black text-emerald-600 text-right">{h.qty > 0 ? h.qty.toLocaleString() : '-'}</td>
                            <td className="px-6 py-4 text-xs font-black text-rose-600 text-right">{h.qty < 0 ? Math.abs(h.qty).toLocaleString() : '-'}</td>
                            <td className="px-6 py-4 text-sm font-black text-slate-900 text-right">{h.balance.toLocaleString()}</td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </ScrollArea>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
