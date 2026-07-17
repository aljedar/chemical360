"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { ClipboardCheck, Loader2, FileDown, History, Package, Download, Eye } from "lucide-react"
import { getGRNHistory } from "@/app/actions/grn"
import { exportGRNPDF } from "@/lib/utils/pdf-export"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"

export function ViewGRNHistoryDialog({ poId, poNumber }: { poId: string, poNumber: string }) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [grns, setGrns] = React.useState<any[]>([])

  const fetchHistory = async () => {
    setLoading(true)
    try {
      const data = await getGRNHistory(poId)
      setGrns(data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    if (open) fetchHistory()
  }, [open])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 transition-all rounded-lg"
        >
          <ClipboardCheck className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl bg-white rounded-[2.5rem] border-0 shadow-2xl p-0 overflow-hidden">
        <DialogHeader className="bg-[#17686F] p-8 text-white relative">
          <div className="absolute top-0 right-0 p-8 opacity-10">
             <History className="h-24 w-24" />
          </div>
          <DialogTitle className="text-2xl font-black tracking-tight uppercase">
            Goods Receipt History
          </DialogTitle>
          <p className="text-[#17686F]/30 font-bold text-[10px] tracking-[0.3em] uppercase mt-1">
             Registry Audit // PO: {poNumber}
          </p>
        </DialogHeader>

        <div className="p-8">
          {loading ? (
            <div className="flex items-center justify-center py-20">
               <Loader2 className="h-8 w-8 animate-spin text-[#17686F]/20" />
            </div>
          ) : grns.length === 0 ? (
            <div className="text-center py-20 space-y-4">
               <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto text-slate-200">
                  <Package className="h-8 w-8" />
               </div>
               <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No GRN Protocols found for this order.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Registry Entry</span>
                 <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Authorized Export</span>
              </div>
              <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                {grns.map((grn) => (
                  <div 
                    key={grn.id}
                    className="group bg-white border border-slate-100 p-5 rounded-[1.5rem] hover:border-[#17686F]/30 hover:shadow-xl transition-all flex items-center justify-between"
                  >
                    <div className="flex items-center gap-4">
                       <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-[#17686F] group-hover:bg-[#17686F] group-hover:text-white transition-all duration-500">
                          <ClipboardCheck className="h-6 w-6" />
                       </div>
                       <div className="space-y-1">
                          <div className="flex items-center gap-2">
                             <span className="text-sm font-black text-[#1D3534] uppercase tracking-tight">{grn.grnNumber}</span>
                             <Badge variant="outline" className="rounded-lg text-[9px] font-black uppercase bg-emerald-50 border-emerald-100 text-emerald-600">
                                {grn.items.reduce((acc: number, item: any) => acc + item.qtyReceived, 0)} ITEMS
                             </Badge>
                          </div>
                          <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                             <span>INV: {grn.invoiceNumber}</span>
                             <span className="opacity-20">•</span>
                             <span>{format(new Date(grn.receivedAt), "dd MMM yyyy")}</span>
                          </div>
                       </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button 
                        onClick={() => window.open(`/dashboard/procurement/grn/${grn.id}`, '_blank')}
                        size="icon"
                        className="h-10 w-10 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border-0 transition-all duration-300"
                        title="View Full Page"
                      >
                         <Eye className="h-5 w-5" />
                      </Button>
                      <Button 
                        onClick={() => exportGRNPDF(grn)}
                        size="icon"
                        className="h-10 w-10 rounded-2xl bg-[#17686F] hover:bg-[#008F72] text-white border-0 shadow-lg shadow-[#17686F]/20 transition-all duration-300"
                        title="Download PDF"
                      >
                         <Download className="h-5 w-5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
