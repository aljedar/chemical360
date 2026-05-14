/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getItemTraceability } from "@/app/actions/inventory"
import { 
  History, 
  Package, 
  ArrowUpRight, 
  ArrowDownRight, 
  RefreshCw, 
  Calendar,
  Box,
  Layers,
  Activity,
  ArrowRight
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export function ItemDetailTraceabilityDialog({ 
  itemId, 
  open, 
  onOpenChange 
}: { 
  itemId: string, 
  open: boolean, 
  onOpenChange: (open: boolean) => void 
}) {
  const [data, setData] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (open && itemId) {
      setLoading(true)
      getItemTraceability(itemId).then((res) => {
        setData(res)
        setLoading(false)
      })
    }
  }, [open, itemId])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-[#FBFCFD] rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-[#1D3534] p-8 text-white flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#17686F] flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                 <History className="h-6 w-6" />
              </div>
              <div>
                 <h2 className="text-xl font-black tracking-tight uppercase">Material Traceability Matrix</h2>
                 <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mt-1">Full Lifecycle Audit Trail</p>
              </div>
           </div>
           {data?.item && (
             <div className="text-right">
                <span className="block text-xl font-black tracking-tighter">{data.item.itemCode}</span>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">{data.item.unit || 'PCS'} Registry</span>
             </div>
           )}
        </div>

        <div className="p-8">
           {loading ? (
              <div className="py-20 text-center flex flex-col items-center gap-4">
                 <RefreshCw className="h-10 w-10 text-[#17686F] animate-spin" />
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Scanning Database Client...</p>
              </div>
           ) : data ? (
              <Tabs defaultValue="batches" className="w-full">
                 <TabsList className="bg-slate-100/50 p-1 rounded-2xl border border-slate-100 mb-8 w-fit">
                    <TabsTrigger value="batches" className="rounded-xl px-8 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">Stock Batches</TabsTrigger>
                    <TabsTrigger value="movements" className="rounded-xl px-8 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">Movement History</TabsTrigger>
                 </TabsList>

                 <TabsContent value="batches" className="m-0 space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                       {data.batches.map((batch: any) => (
                          <div key={batch.id} className="p-6 bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                             <div className="flex items-center justify-between mb-4">
                                <div className="flex items-center gap-3">
                                   <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                                      <Layers className="h-4 w-4" />
                                   </div>
                                   <span className="font-black text-xs text-[#1D3534] tracking-tight">{batch.batchNumber}</span>
                                </div>
                                <Badge variant="outline" className="rounded-lg border-slate-100 text-[8px] font-bold uppercase px-2">
                                   {new Date(batch.receivedAt).toLocaleDateString('en-GB')}
                                </Badge>
                             </div>
                             <div className="flex items-end justify-between mt-6">
                                <div>
                                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Initial Receipt</p>
                                   <p className="text-lg font-black text-slate-900 leading-none mt-1">{batch.quantityReceived}</p>
                                </div>
                                <ArrowRight className="h-4 w-4 text-slate-200 mb-1" />
                                <div className="text-right">
                                   <p className="text-[9px] font-black text-[#17686F] uppercase tracking-widest">Remaining</p>
                                   <p className="text-lg font-black text-[#17686F] leading-none mt-1">{batch.quantityRemaining}</p>
                                </div>
                             </div>
                             <div className="mt-6 h-1.5 bg-slate-50 rounded-full overflow-hidden border border-slate-100/50">
                                <div 
                                  className="h-full bg-gradient-to-r from-[#17686F] to-[#008F72] rounded-full transition-all duration-1000"
                                  style={{ width: `${(batch.quantityRemaining / batch.quantityReceived) * 100}%` }}
                                />
                             </div>
                          </div>
                       ))}
                       {data.batches.length === 0 && (
                          <div className="md:col-span-2 py-20 text-center border-2 border-dashed border-slate-100 rounded-[2rem]">
                             <Box className="h-10 w-10 text-slate-100 mx-auto mb-4" />
                             <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No Active Batches Found</p>
                          </div>
                       )}
                    </div>
                 </TabsContent>

                 <TabsContent value="movements" className="m-0 space-y-3">
                    <div className="max-h-[400px] overflow-y-auto pr-2 space-y-3 scrollbar-hide">
                       {data.movements.map((m: any) => (
                          <div key={m.id} className="flex items-center justify-between p-5 rounded-3xl bg-white border border-slate-100 hover:border-[#17686F]/20 transition-all cursor-default group">
                             <div className="flex items-center gap-5 min-w-0">
                                <div className={cn(
                                   "h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110",
                                   m.type === "GRN" ? "bg-emerald-50 text-emerald-600" : m.type === "MIN" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"
                                )}>
                                   {m.type === "GRN" ? <ArrowUpRight className="h-6 w-6" /> : m.type === "MIN" ? <ArrowDownRight className="h-6 w-6" /> : <RefreshCw className="h-5 w-5" />}
                                </div>
                                <div className="flex flex-col min-w-0">
                                   <div className="flex items-center gap-2">
                                      <span className="text-[12px] font-black text-slate-900 tracking-tight leading-none uppercase">{m.type} REPORT</span>
                                      <span className="text-[10px] font-bold text-slate-400">/ {m.referenceId}</span>
                                   </div>
                                   <div className="flex items-center gap-3 mt-2">
                                      <div className="flex items-center gap-1.5 text-[9px] font-black text-slate-400 uppercase tracking-tighter">
                                         <Calendar className="h-3 w-3" />
                                         {new Date(m.date).toLocaleDateString('en-GB')}
                                      </div>
                                      <Badge variant="outline" className="rounded-lg border-slate-100 text-[8px] font-bold px-2 py-0">
                                         Batch: {m.batch?.batchNumber || 'N/A'}
                                      </Badge>
                                   </div>
                                </div>
                             </div>
                             <div className="flex flex-col items-end">
                                <span className={cn(
                                   "text-base font-black tracking-tighter",
                                   m.type === "GRN" ? "text-emerald-500" : m.type === "MIN" ? "text-rose-500" : "text-amber-500"
                                )}>
                                   {m.type === "GRN" ? `+${m.quantity}` : `-${m.quantity}`}
                                </span>
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest mt-1">Movement Volume</span>
                             </div>
                          </div>
                       ))}
                       {data.movements.length === 0 && (
                          <div className="py-20 text-center">
                             <Activity className="h-10 w-10 text-slate-100 mx-auto mb-4" />
                             <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No Movement History Registered</p>
                          </div>
                       )}
                    </div>
                 </TabsContent>
              </Tabs>
           ) : (
              <div className="py-20 text-center">
                 <p className="text-slate-400">Material Traceability Record not found.</p>
              </div>
           )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
