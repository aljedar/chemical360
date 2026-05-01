/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { Badge } from "@/components/ui/badge"
import { CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowDownRight, ArrowUpRight, History, PackagePlus, Box, Package, Plus, Minus } from "lucide-react"
import { IssueMaterialDialog } from "@/components/stock/issue-material-dialog"
import { AddStockDialog } from "@/components/stock/add-stock-dialog"
import { RegisterMaterialDialog } from "@/components/stock/register-material-dialog"

import { PageHeader } from "@/components/layout/page-header"

export default async function StockDashboardPage() {
  const [movements, allMovementsRaw] = await Promise.all([
    prisma.stockMovement.findMany({
      orderBy: { date: 'desc' },
      take: 20
    }),
    prisma.stockMovement.findMany(),
  ])

  const stockLevels: Record<string, { material: string, qty: number }> = {}
  allMovementsRaw.forEach((m: any) => {
    if (!stockLevels[m.material]) {
      stockLevels[m.material] = { material: m.material, qty: 0 }
    }
    if (m.type === "RECEIPT") {
      stockLevels[m.material].qty += m.quantity
    } else {
      stockLevels[m.material].qty -= m.quantity
    }
  })

  const levels = Object.values(stockLevels).sort((a, b) => b.qty - a.qty)

  const materials = levels.length > 0 
    ? levels.map(l => l.material)
    : ["Steel Sheets", "Inverter Casing", "Aluminum Billets", "Wiring Loom", "Connectors"]

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Inventory & Material Matrix"
        title="Stock Control"
        description="Precision tracking of raw materials and enterprise hardware assets."
        icon={Box}
      >
        <div className="flex items-center gap-4">
           <RegisterMaterialDialog customTrigger={
             <div className="rounded-2xl h-12 border border-slate-100 bg-white text-slate-400 font-bold uppercase tracking-widest text-[9px] px-8 hover:text-[#17686F] hover:border-[#17686F]/30 transition-all cursor-pointer flex items-center justify-center shadow-sm">
                Register SKU
             </div>
           } />
           <AddStockDialog materials={materials} customTrigger={
             <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[10px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
                <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Stock
             </div>
           } />
           <IssueMaterialDialog materials={materials} customTrigger={
             <div className="rounded-2xl h-12 bg-white border border-slate-100 text-slate-400 font-bold uppercase tracking-widest text-[9px] px-8 hover:text-rose-500 hover:border-rose-100 transition-all cursor-pointer flex items-center justify-center shadow-sm">
                <Minus className="h-4 w-4 mr-2" /> Issue
             </div>
           } />
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* ACTION CARD */}
        <div className="lg:col-span-8 group relative overflow-hidden bg-white rounded-[2rem] border border-slate-100 p-10 shadow-xl shadow-slate-200/20">
           <div className="absolute -right-6 -bottom-6 opacity-[0.02] group-hover:opacity-[0.05] transition-opacity duration-1000">
              <PackagePlus className="w-64 h-64" />
           </div>
           <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-6">
                 <div className="h-16 w-16 bg-[#17686F] rounded-2xl flex items-center justify-center text-white shadow-xl shadow-[#17686F]/20">
                    <PackagePlus className="w-8 h-8" />
                 </div>
                 <div>
                    <h3 className="text-3xl font-extrabold tracking-tight text-[#1D3534]">Inventory Control</h3>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F] mt-2">Industrial Stock Management System</p>
                 </div>
              </div>
              <p className="text-base text-slate-500 max-w-2xl leading-relaxed font-medium">
                 Update real-time inventory levels by registering new material receipts or issuing stock for production orders. Ensure data integrity by validating SKU entries.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                 <AddStockDialog materials={materials} />
                 <RegisterMaterialDialog />
              </div>
           </div>
        </div>

        {/* STATUS CARD */}
        <div className="lg:col-span-4 bg-[#1D3534] text-white rounded-[2rem] p-10 shadow-2xl relative overflow-hidden group">
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-[0.05] scale-[3] text-[#17686F] group-hover:scale-[3.5] transition-transform duration-1000 rotate-12">
              <Box className="h-32 w-32" />
           </div>
           
           <div className="space-y-4 relative z-10 h-full flex flex-col justify-between">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]">System Integrity</span>
                <div className="text-5xl font-black tracking-tighter leading-none mt-2">ACTIVE</div>
                <div className="h-1.5 w-12 bg-[#17686F] rounded-full mt-6" />
              </div>
              
              <div className="space-y-6 pt-12">
                 <div className="flex justify-between items-end border-b border-white/5 pb-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total SKU</span>
                    <span className="text-4xl font-black text-white leading-none">{levels.length.toString().padStart(2, '0')}</span>
                 </div>
                 <div className="flex justify-between items-end border-b border-white/5 pb-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#D63031]">Low Stock</span>
                    <span className="text-4xl font-black text-[#D63031] leading-none">{levels.filter(l => l.qty < 10).length.toString().padStart(2, '0')}</span>
                 </div>
              </div>
           </div>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* MATERIAL REGISTRY */}
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
          <div className="px-10 py-8 bg-[#F8F9FA]/50 border-b border-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-5">
                 <div className="h-10 w-10 bg-white border border-slate-100 rounded-xl text-[#17686F] flex items-center justify-center shadow-sm">
                    <Package className="w-5 h-5" />
                 </div>
                 <div>
                    <h3 className="text-lg font-extrabold text-[#1D3534] tracking-tight leading-none uppercase">Registry</h3>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Current Balances</p>
                 </div>
              </div>
              <Badge variant="outline" className="px-4 py-1.5 rounded-xl border-slate-100 bg-white text-slate-400 font-bold text-[9px] tracking-widest shadow-sm">
                 {levels.length} SKU REGISTERED
              </Badge>
          </div>
          <CardContent className="p-0">
             <Table>
               <TableHeader className="bg-[#F8F9FA]/30">
                 <TableRow className="hover:bg-transparent border-b border-slate-50 h-16">
                    <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest pl-10">Material</TableHead>
                    <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest text-right pr-10">Stock Balance</TableHead>
                 </TableRow>
               </TableHeader>
               <TableBody>
                 {levels.map((l, i) => (
                   <TableRow key={i} className="hover:bg-[#F8F9FA]/50 transition-all border-b border-slate-50 group h-20">
                      <TableCell className="pl-10">
                        <div className="flex items-center gap-4">
                          <div className="h-9 w-9 rounded-lg bg-[#17686F] flex items-center justify-center text-white font-black text-[9px] shadow-sm flex-shrink-0 group-hover:scale-110 transition-transform">
                            ST
                          </div>
                          <span className="font-bold text-[14px] text-[#2D3436] tracking-tight">{l.material}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right pr-10">
                         <div className={`inline-flex flex-col items-end px-4 py-1.5 rounded-xl ${l.qty < 10 ? 'bg-rose-50 border border-rose-100 text-[#D63031]' : 'bg-slate-50 border border-slate-100 text-[#1D3534]'}`}>
                            <span className="text-[14px] font-black tracking-tight">{l.qty.toFixed(0)} UNITS</span>
                            {l.qty < 10 && <span className="text-[8px] font-black uppercase tracking-widest text-[#D63031]/60">Critical Level</span>}
                         </div>
                      </TableCell>
                   </TableRow>
                 ))}
                 {levels.length === 0 && (
                   <TableRow>
                      <TableCell colSpan={2} className="h-60 text-center">
                         <div className="flex flex-col items-center gap-4 py-12">
                            <Box className="h-10 w-10 text-slate-100" />
                            <p className="text-[11px] font-bold text-slate-300 tracking-widest uppercase ">Empty Registry</p>
                         </div>
                      </TableCell>
                   </TableRow>
                 )}
               </TableBody>
             </Table>
          </CardContent>
        </div>

        {/* FLUX FEED */}
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <div className="px-10 py-8 bg-[#F8F9FA]/50 border-b border-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-5">
                   <div className="h-10 w-10 bg-white border border-slate-100 rounded-xl text-[#17686F] flex items-center justify-center shadow-sm">
                      <History className="w-5 h-5" />
                   </div>
                   <div>
                      <h3 className="text-lg font-extrabold text-[#1D3534] tracking-tight leading-none uppercase text-nowrap">Audit Log</h3>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">Flow Delta</p>
                   </div>
                </div>
                <Badge className="rounded-xl bg-[#1D3534] text-white font-bold uppercase text-[9px] tracking-widest px-4 py-1.5 border-0">
                   LIVE FLOW
                </Badge>
            </div>
            <CardContent className="p-0">
               <Table>
                 <TableHeader className="bg-[#F8F9FA]/30">
                   <TableRow className="hover:bg-transparent border-b border-slate-50 h-16">
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest pl-10">Transaction</TableHead>
                      <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest">Descriptor</TableHead>
                      <TableHead className="text-right text-slate-400 font-black uppercase text-[10px] tracking-widest pr-10">Delta</TableHead>
                   </TableRow>
                 </TableHeader>
                 <TableBody>
                    {movements.map((m: any) => (
                       <TableRow key={m.id} className="hover:bg-[#F8F9FA]/50 transition-all border-b border-slate-50 group h-20">
                          <TableCell className="pl-10">
                             <div className="flex items-center gap-4">
                                <div className={`h-9 w-9 rounded-lg border-0 flex items-center justify-center shadow-sm transition-all group-hover:scale-110 ${m.type === "RECEIPT" ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                                   {m.type === "RECEIPT" ? (
                                      <ArrowUpRight className="h-5 w-5" />
                                   ) : (
                                      <ArrowDownRight className="h-5 w-5" />
                                   )}
                                </div>
                                <div className="flex flex-col">
                                   <span className={`text-[9px] font-black tracking-widest uppercase ${m.type === "RECEIPT" ? 'text-emerald-500' : 'text-rose-400'}`}>
                                      {m.type}
                                   </span>
                                   <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest leading-none mt-1">
                                      {new Date(m.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                                   </span>
                                </div>
                             </div>
                          </TableCell>
                          <TableCell className="text-[12px] font-bold text-[#2D3436] truncate max-w-[120px] uppercase tracking-tight">{m.material}</TableCell>
                          <TableCell className={`text-right pr-10 font-bold text-sm tracking-tight ${m.type === "RECEIPT" ? 'text-emerald-600' : 'text-rose-500'}`}>
                             {m.type === "RECEIPT" ? `+ ${m.quantity}` : `- ${m.quantity}`}
                          </TableCell>
                       </TableRow>
                    ))}
                    {movements.length === 0 && (
                       <TableRow>
                          <TableCell colSpan={3} className="h-60 text-center">
                             <div className="flex flex-col items-center gap-4 py-12">
                                <History className="h-10 w-10 text-slate-100" />
                                <p className="text-[11px] font-bold text-slate-300 tracking-widest uppercase ">No Movement History</p>
                             </div>
                          </TableCell>
                       </TableRow>
                    )}
                 </TableBody>
               </Table>
            </CardContent>
        </div>
      </div>
    </div>
  )
}
