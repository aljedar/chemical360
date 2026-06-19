"use client"

import * as React from "react"
import { Search, Plus, Cog, History, Eye, FileText, Pencil } from "lucide-react"
import { exportManufacturingSheetPDF } from "@/lib/utils/pdf-export"
import { getManufacturingSheet } from "@/app/actions/product-builder"
import { toast } from "sonner"
import { PageHeader } from "../layout/page-header"
import { NewSheetDialog } from "./new-sheet-dialog"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function ProductBuilderRegistry({ initialSheets }: { initialSheets: any[] }) {
  const [search, setSearch] = React.useState("")

  const filteredSheets = React.useMemo(() => {
    return initialSheets.filter(sheet => {
      const searchStr = search.toLowerCase()
      return (
        (sheet.sheetNumber?.toLowerCase() || "").includes(searchStr) ||
        (sheet.itemMaster?.itemCode?.toLowerCase() || "").includes(searchStr) ||
        (sheet.itemMaster?.description?.toLowerCase() || "").includes(searchStr)
      )
    })
  }, [initialSheets, search])

  return (
    <div className="space-y-10 py-8 px-10">
      <PageHeader 
        tagline="Engineering Workflow Registry"
        title="Product Builder"
        description="Create and manage manufacturing sheets, operations, and bill of quantities."
      >
        <NewSheetDialog customTrigger={
          <Button className="rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold uppercase tracking-[0.2em] text-[10px] px-10 border-0 group gap-4 transition-all">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Create Manufacturing Sheet
          </Button>
        } />
      </PageHeader>

      <div className="grid grid-cols-12 gap-8 items-center bg-white/40 backdrop-blur-sm p-2 rounded-[2.5rem] border border-white/60">
        <div className="col-span-4 bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col relative overflow-hidden group">
          <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#17686F] transform -translate-x-full group-hover:translate-x-0 transition-transform" />
          <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-1">Active Sheets</span>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-[#1D3534] tracking-tighter">{filteredSheets.length}</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Units Found</span>
          </div>
        </div>

        <div className="col-span-8 relative">
          <Search className="absolute left-8 top-1/2 -translate-y-1/2 h-5 w-5 text-[#17686F]/30" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Sheet N°, Code or Description..."
            className="w-full pl-16 pr-24 h-24 bg-white border border-slate-100 rounded-[2rem] text-sm font-bold placeholder:text-slate-300 focus:outline-none focus:ring-4 focus:ring-[#17686F]/5 focus:border-[#17686F]/40 transition-all shadow-sm"
          />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Sheet N°</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Rev</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Product Code</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Description</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Dwg N° / Rev</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400">Date Added</th>
              <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Status</th>
            </tr>
          </thead>
          <tbody>
            {filteredSheets.map((sheet) => (
              <tr key={sheet.id} className="group hover:bg-slate-50/50 transition-colors border-b border-slate-50 last:border-0">
                <td className="px-8 py-6">
                  <span className="font-mono font-black text-[#17686F] text-sm tracking-tighter">{sheet.sheetNumber}</span>
                </td>
                <td className="px-8 py-6">
                   <Badge variant="outline" className="rounded-lg bg-slate-100 border-slate-200 text-slate-500 font-bold px-3 py-1">
                      R{sheet.revision}
                   </Badge>
                </td>
                <td className="px-8 py-6 font-mono font-bold text-[#1D3534] text-xs">{sheet.itemMaster?.itemCode}</td>
                <td className="px-8 py-6 max-w-[200px] lg:max-w-[300px]">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-[#1D3534] truncate">{sheet.itemMaster?.description}</span>
                  </div>
                </td>
                <td className="px-8 py-6">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-500 uppercase">{sheet.itemMaster?.drawingNo || 'N/A'}</span>
                    <Badge className="bg-[#17686F]/10 text-[#17686F] hover:bg-[#17686F]/10 border-0 text-[9px] font-black">V{sheet.itemMaster?.revision}</Badge>
                  </div>
                </td>
                <td className="px-8 py-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {format(new Date(sheet.dateAdded), 'dd/MM/yyyy')}
                </td>
                <td className="px-8 py-6 text-right">
                  <div className="flex items-center justify-end gap-3">
                    <Badge className={
                      sheet.status === 'ACTIVE' 
                        ? 'bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/10 border-0 font-black tracking-widest text-[9px]' 
                        : 'bg-slate-200 text-slate-400 hover:bg-slate-200 border-0 font-black tracking-widest text-[9px]'
                    }>
                      {sheet.status}
                    </Badge>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={async () => {
                        const fullSheet = await getManufacturingSheet(sheet.id)
                        if (fullSheet) {
                          exportManufacturingSheetPDF(fullSheet)
                        } else {
                          toast.error("Failed to fetch sheet data")
                        }
                      }}
                      className="h-10 w-10 rounded-xl text-slate-300 hover:text-emerald-600 hover:bg-emerald-50/50"
                    >
                      <FileText className="h-4 w-4" />
                    </Button>
                    <NewSheetDialog editId={sheet.id} customTrigger={
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-300 hover:text-amber-600 hover:bg-amber-50/50">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    } />
                    <NewSheetDialog editId={sheet.id} customTrigger={
                      <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-300 hover:text-[#17686F] hover:bg-[#17686F]/5">
                        <Eye className="h-4 w-4" />
                      </Button>
                    } />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
