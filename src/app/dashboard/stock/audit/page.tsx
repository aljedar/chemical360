import { prisma } from "@/lib/prisma"
import { History, ArrowUpRight, ArrowDownRight, RefreshCw, Box, Calendar, FileText, User } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export const dynamic = "force-dynamic"

export default async function StockAuditLedgerPage() {
  const movements = await prisma.stockMovement.findMany({
    orderBy: { date: 'desc' },
    include: {
      itemMaster: true,
      batch: true
    }
  })

  return (
    <div className="p-8 space-y-10 pb-24">
      <PageHeader 
        tagline="Inventory Traceability"
        title="Full Audit Ledger"
        description="Comprehensive historical log of all stock movements, adjustments, and receipts."
        icon={History}
      />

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
              <TableRow key={m.id} className="h-20 border-b border-slate-50 hover:bg-slate-50/50 transition-all group">
                <TableCell className="pl-10">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-700">{format(new Date(m.date), 'dd MMM yyyy')}</span>
                    <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">{format(new Date(m.date), 'HH:mm:ss')}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-col">
                    <span className="text-[12px] font-black text-[#17686F] tracking-tight">{m.itemMaster.itemCode}</span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase truncate max-w-[200px]">{m.itemMaster.description}</span>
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
        {movements.length === 0 && (
          <div className="py-40 flex flex-col items-center justify-center text-slate-200">
            <History className="h-16 w-16 mb-4 opacity-20" />
            <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-40">No records found in ledger</p>
          </div>
        )}
      </div>
    </div>
  )
}
