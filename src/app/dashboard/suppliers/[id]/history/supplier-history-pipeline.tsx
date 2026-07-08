"use client"

import { useState } from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Filter } from "lucide-react"
import { format } from "date-fns"

type SupplierPipelineItem = {
  id: string
  date: Date
  poNumber: string
  status: string
  items: { qty: number, description: string, unitCost: number }[]
  totalAmount: number
  isManualJournal?: boolean
}

export function SupplierHistoryPipeline({ data }: { data: SupplierPipelineItem[] }) {
  const [search, setSearch] = useState("")
  const [filterStatus, setFilterStatus] = useState("ALL")

  const filteredData = data.filter(item => {
    const searchLower = search.toLowerCase()
    const matchesSearch = 
      item.poNumber.toLowerCase().includes(searchLower) ||
      item.items.some(i => i.description.toLowerCase().includes(searchLower))

    const matchesStatus = filterStatus === "ALL" || item.status === filterStatus

    return matchesSearch && matchesStatus
  })

  // Derive unique statuses for the filter dropdown
  const uniqueStatuses = Array.from(new Set(data.map(d => d.status)))

  return (
    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
      <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
         <h2 className="text-sm font-black uppercase tracking-widest text-[#1D3534]">Purchase Order Pipeline</h2>
         
         <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search PO, items..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#17686F]/20 focus:border-[#17686F] transition-all w-64 text-[#1D3534] placeholder:text-slate-400"
              />
            </div>
            
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="pl-9 pr-8 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#17686F]/20 focus:border-[#17686F] transition-all appearance-none cursor-pointer text-[#1D3534]"
              >
                <option value="ALL">All Statuses</option>
                {uniqueStatuses.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
         </div>
      </div>
      <div className="p-0">
         <Table>
            <TableHeader className="bg-slate-50/50">
               <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-8 h-12">Date</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">PO Number</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Status</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Items</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12 text-right pr-8">Total Amount</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {filteredData.map((po) => (
                 <TableRow key={po.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                    <TableCell className="pl-8 py-4 text-xs font-bold text-slate-500">
                      {format(new Date(po.date), 'dd/MM/yyyy')}
                    </TableCell>
                    <TableCell className="py-4 font-black text-[#17686F]">
                      <div className="flex items-center gap-2">
                        <span>{po.poNumber}</span>
                        {po.isManualJournal && (
                          <span className="px-2 py-0.5 bg-amber-50 text-amber-600 rounded text-[9px] font-bold uppercase tracking-wider">
                            Manual Journal Entry
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="py-4 font-bold">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-md text-[10px] uppercase tracking-widest">{po.status}</span>
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="space-y-1">
                        {po.items.map((item, idx) => (
                          <div key={idx} className="text-xs text-slate-600 font-medium line-clamp-1">
                            {item.qty || 1}x {item.description || "Item"} @ {(item.unitCost || 0).toLocaleString()} AED
                          </div>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="py-4 text-right pr-8 font-black text-[#1D3534]">
                      {(po.totalAmount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} AED
                    </TableCell>
                 </TableRow>
               ))}
               {filteredData.length === 0 && (
                 <TableRow>
                   <TableCell colSpan={5} className="h-32 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">No matching records found</TableCell>
                 </TableRow>
               )}
            </TableBody>
         </Table>
      </div>
    </div>
  )
}
