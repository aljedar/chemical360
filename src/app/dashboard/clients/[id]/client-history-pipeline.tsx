"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Filter } from "lucide-react"

type PipelineItem = {
  id: string
  date: Date
  type: "ENQUIRY" | "QUOTATION" | "JOB_ORDER" | "INVOICE" | "ACCOUNTING_TX" | "MANUAL_JOURNAL" | "PDC"
  refNumber: string
  status: string
  clientPo: string
  itemsSummary: { qty: number, description: string, price: number }[]
  totalValue: number
  href?: string   // destination when row is clicked
}

function ExpandableText({ text, qty, price }: { text: string, qty: number, price: number }) {
  const [expanded, setExpanded] = useState(false)
  const maxLength = 45
  const safeText = text || "No Description"
  const isLong = safeText.length > maxLength

  return (
    <div className="text-xs text-slate-600 font-medium leading-relaxed">
      <span className="font-bold text-slate-700">{qty || 1}x</span>{" "}
      <span className="break-words">{expanded ? safeText : (isLong ? `${safeText.slice(0, maxLength).trim()}...` : safeText)}</span>{" "}
      <span className="font-bold text-[#17686F] whitespace-nowrap">@ {(price || 0).toLocaleString()} AED</span>
      {isLong && (
        <button 
          onClick={() => setExpanded(!expanded)} 
          className="ml-2 text-[9px] font-black uppercase tracking-widest text-[#17686F] hover:underline whitespace-nowrap"
        >
          {expanded ? "Less" : "More"}
        </button>
      )}
    </div>
  )
}

function ExpandableItemsList({ items }: { items: { qty: number, description: string, price: number }[] }) {
  const [expanded, setExpanded] = useState(false)
  
  if (!items || items.length === 0) return null

  const displayItems = expanded ? items : items.slice(0, 2)
  const hasMore = items.length > 2

  return (
    <div className="space-y-1">
      {displayItems.map((i, idx) => (
        <ExpandableText key={idx} qty={i.qty} text={i.description} price={i.price} />
      ))}
      {hasMore && (
        <button 
          onClick={() => setExpanded(!expanded)} 
          className="mt-2 text-[9px] font-black uppercase tracking-widest text-slate-400 hover:text-[#17686F] transition-colors"
        >
          {expanded ? "Show Less" : `+ ${items.length - 2} More Items`}
        </button>
      )}
    </div>
  )
}

export function ClientHistoryPipeline({ data }: { data: PipelineItem[] }) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [filterType, setFilterType] = useState("ALL")

  const filteredData = data.filter(item => {
    // Search filter
    const searchLower = search.toLowerCase()
    const matchesSearch = 
      item.refNumber.toLowerCase().includes(searchLower) ||
      item.clientPo.toLowerCase().includes(searchLower) ||
      item.itemsSummary.some(i => i.description.toLowerCase().includes(searchLower))

    // Type filter
    const matchesType = filterType === "ALL" || item.type === filterType

    return matchesSearch && matchesType
  })

  const getTypeColor = (type: string) => {
    switch (type) {
      case "ENQUIRY": return "bg-orange-50 text-orange-600"
      case "QUOTATION": return "bg-blue-50 text-blue-600"
      case "JOB_ORDER": return "bg-purple-50 text-purple-600"
      case "INVOICE": return "bg-emerald-50 text-emerald-600"
      case "ACCOUNTING_TX": return "bg-indigo-50 text-indigo-600"
      case "MANUAL_JOURNAL": return "bg-amber-50 text-amber-600"
      case "PDC": return "bg-teal-50 text-teal-600"
      default: return "bg-slate-50 text-slate-600"
    }
  }

  return (
    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
      <div className="p-8 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
         <h2 className="text-sm font-black uppercase tracking-widest text-[#1D3534]">Interaction Pipeline</h2>
         
         <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search ref, PO, items..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-2 focus:ring-[#17686F]/20 focus:border-[#17686F] transition-all w-64 text-[#1D3534] placeholder:text-slate-400"
              />
            </div>
            
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="pl-9 pr-8 py-2 bg-slate-50 border border-slate-100 rounded-xl text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#17686F]/20 focus:border-[#17686F] transition-all appearance-none cursor-pointer text-[#1D3534]"
              >
                <option value="ALL">All Documents</option>
                <option value="ENQUIRY">Enquiries</option>
                <option value="QUOTATION">Quotations</option>
                <option value="JOB_ORDER">Job Orders</option>
                <option value="INVOICE">Invoices</option>
              </select>
            </div>
         </div>
      </div>
      <div className="p-0 overflow-x-auto">
         <Table className="min-w-max w-full">
            <TableHeader className="bg-slate-50/50">
               <TableRow className="border-0 hover:bg-transparent">
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-8 h-12">Date</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Type</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Ref Number</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Status</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">LPO / Client PO</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12 w-[350px]">Items</TableHead>
                  <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12 text-right pr-8">Value</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {filteredData.map((item) => (
                 <TableRow
                   key={item.id}
                   className={`border-b border-slate-50 transition-colors ${
                     item.href
                       ? "hover:bg-[#17686F]/5 cursor-pointer"
                       : "hover:bg-slate-50/50"
                   }`}
                   onClick={() => item.href && router.push(item.href)}
                 >
                    <TableCell className="pl-8 py-4 text-xs font-bold text-slate-500 whitespace-nowrap">
                      {new Date(item.date).toLocaleDateString('en-GB')}
                    </TableCell>
                    <TableCell className="py-4 font-bold whitespace-nowrap">
                      <span className={`px-3 py-1 rounded-md text-[9px] font-black uppercase tracking-widest ${getTypeColor(item.type)}`}>
                        {item.type === "MANUAL_JOURNAL" 
                          ? "Manual Journal Entry" 
                          : item.type === "PDC" 
                          ? "PDC Cheque" 
                          : item.type.replace("_", " ")}
                      </span>
                    </TableCell>
                    <TableCell className="py-4 font-black text-[#17686F] whitespace-nowrap">
                      <span className={item.href ? "group-hover:underline underline-offset-2" : ""}>
                        {item.refNumber}
                      </span>
                    </TableCell>
                    <TableCell className="py-4 font-bold whitespace-nowrap">
                      <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-md text-[9px] uppercase tracking-widest">{item.status}</span>
                    </TableCell>
                    <TableCell className="py-4 font-bold text-slate-500 whitespace-nowrap">{item.clientPo || "—"}</TableCell>
                    <TableCell className="py-4 w-[350px]">
                      <ExpandableItemsList items={item.itemsSummary} />
                    </TableCell>
                    <TableCell className="py-4 text-right pr-8 font-black text-[#1D3534] whitespace-nowrap">
                      {(item.totalValue || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })} AED
                    </TableCell>
                 </TableRow>
               ))}
               {filteredData.length === 0 && (
                 <TableRow>
                   <TableCell colSpan={7} className="h-32 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">No matching records found</TableCell>
                 </TableRow>
               )}
            </TableBody>
         </Table>
      </div>
    </div>
  )
}
