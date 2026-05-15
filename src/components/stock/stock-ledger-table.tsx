"use client"

import * as React from "react"
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import { ArrowUpRight, ArrowDownRight, RefreshCw, Info } from "lucide-react"
import { MaterialIntelligenceHub } from "./material-intelligence-hub"

interface StockLedgerTableProps {
  movements: any[]
}

export function StockLedgerTable({ movements }: StockLedgerTableProps) {
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null)

  return (
    <>
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
        <Table>
          <TableHeader className="bg-slate-50/50">
            <TableRow className="h-16 border-b border-slate-100 hover:bg-transparent">
              <TableHead className="pl-10 text-[10px] font-black uppercase tracking-widest text-slate-400">Date & Time</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Item Details</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Type</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Quantity</TableHead>
              <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400">Reference</TableHead>
              <TableHead className="pr-10 text-[10px] font-black uppercase tracking-widest text-slate-400">Remarks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {movements.map((m) => (
              <TableRow 
                key={m.id} 
                className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-all group cursor-pointer"
                onClick={() => setSelectedItemId(m.itemMasterId)}
              >
                <TableCell className="pl-10">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-700">{format(new Date(m.date), 'dd MMM yyyy')}</span>
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">{format(new Date(m.date), 'HH:mm:ss')}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-[12px] font-black text-[#17686F] tracking-tight group-hover:underline">{m.itemMaster.itemCode}</span>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Info className="h-2.5 w-2.5 text-slate-400" />
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">View History</span>
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase truncate max-w-[200px] mt-0.5">{m.itemMaster.description}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "h-8 w-8 rounded-lg flex items-center justify-center shrink-0",
                      m.type === "GRN" ? "bg-emerald-500/10 text-emerald-500" : m.type === "MIN" ? "bg-rose-500/10 text-rose-500" : "bg-amber-500/10 text-amber-500"
                    )}>
                      {m.type === "GRN" ? <ArrowUpRight className="h-4 w-4" /> : m.type === "MIN" ? <ArrowDownRight className="h-4 w-4" /> : <RefreshCw className="h-3 w-3" />}
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-600">{m.type}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex flex-col items-end">
                    <span className={cn(
                      "text-sm font-black tracking-tight",
                      m.type === "GRN" ? "text-emerald-500" : m.type === "MIN" ? "text-rose-500" : m.quantity >= 0 ? "text-emerald-500" : "text-rose-500"
                    )}>
                      {m.type === "GRN" ? `+${m.quantity}` : m.type === "MIN" ? `-${m.quantity}` : m.quantity >= 0 ? `+${m.quantity}` : m.quantity}
                    </span>
                    <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter">{m.itemMaster.unit || 'PCS'}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="rounded-lg border-slate-100 bg-slate-50/50 text-[10px] font-bold px-2 py-0.5 text-slate-600">
                      {m.referenceId || "N/A"}
                    </Badge>
                  </div>
                </TableCell>
                <TableCell className="pr-10">
                  <p className="text-xs font-medium text-slate-400 italic max-w-[200px] truncate">
                    {m.remarks || "No additional remarks"}
                  </p>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <MaterialIntelligenceHub 
        itemId={selectedItemId} 
        onClose={() => setSelectedItemId(null)} 
      />
    </>
  )
}
