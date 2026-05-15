"use client"

import * as React from "react"
import { 
  ArrowDownRight, 
  ArrowUpRight, 
  History, 
  RefreshCw,
  Activity,
  ChevronRight
} from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { MaterialIntelligenceHub } from "./material-intelligence-hub"

interface LiveStockFeedProps {
  movements: any[]
}

export function LiveStockFeed({ movements }: LiveStockFeedProps) {
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null)

  return (
    <>
      <div className="bg-[#1D3534] rounded-[2.5rem] shadow-2xl shadow-[#1D3534]/30 overflow-hidden sticky top-8">
        <div className="p-10 border-b border-white/5 bg-white/[0.02]">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className="h-10 w-10 bg-[#17686F] rounded-xl flex items-center justify-center text-white">
                <Activity className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-black text-white tracking-tight uppercase">Live Feed</h3>
            </div>
            <div className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse shadow-lg shadow-emerald-500/50" />
          </div>
          
          <div className="space-y-6">
            {movements.map((m) => (
              <div 
                key={m.id} 
                onClick={() => setSelectedItemId(m.itemMasterId)}
                className="flex items-center justify-between p-4 rounded-3xl bg-white/[0.03] border border-white/5 hover:bg-white/[0.06] transition-all cursor-pointer group"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className={cn(
                    "h-10 w-10 rounded-xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover:scale-110",
                    m.type === "GRN" ? "bg-emerald-500/10 text-emerald-500" : m.type === "MIN" ? "bg-rose-500/10 text-rose-500" : "bg-amber-500/10 text-amber-500"
                  )}>
                    {m.type === "GRN" ? <ArrowUpRight className="h-5 w-5" /> : m.type === "MIN" ? <ArrowDownRight className="h-5 w-5" /> : <RefreshCw className="h-4 w-4" />}
                  </div>
                  <div className="flex flex-col min-w-0">
                    <span className="text-[12px] font-black text-white truncate tracking-tight group-hover:text-emerald-400">{m.itemMaster.itemCode}</span>
                    <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest mt-1 truncate">{m.itemMaster.description}</span>
                  </div>
                </div>
                <div className="flex flex-col items-end shrink-0 pl-4">
                  <span className={cn(
                    "text-sm font-black tracking-tight",
                    m.type === "GRN" ? "text-emerald-400" : m.type === "MIN" ? "text-rose-400" : m.quantity >= 0 ? "text-emerald-400" : "text-rose-400"
                  )}>
                    {m.type === "GRN" ? `+${m.quantity}` : m.type === "MIN" ? `-${m.quantity}` : m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                  </span>
                  <span className="text-[8px] font-black uppercase text-white/20 tracking-tighter mt-1">{m.itemMaster.unit || 'PCS'}</span>
                </div>
              </div>
            ))}
            {movements.length === 0 && (
              <div className="py-12 text-center">
                <History className="h-8 w-8 text-white/10 mx-auto mb-4" />
                <p className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em]">Awaiting Transactions</p>
              </div>
            )}
          </div>
          
          <Link href="/dashboard/stock/audit">
            <Button className="w-full mt-10 h-14 rounded-[1.5rem] bg-white/5 hover:bg-white/10 text-white text-[10px] font-black uppercase tracking-[0.2em] transition-all border border-white/10 shadow-xl group">
              View Full Audit Ledger <ChevronRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </div>

      <MaterialIntelligenceHub 
        itemId={selectedItemId} 
        onClose={() => setSelectedItemId(null)} 
      />
    </>
  )
}
