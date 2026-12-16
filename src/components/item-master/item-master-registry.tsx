"use client"

import * as React from "react"
import Link from "next/link"
import { Search, Plus, ClipboardList } from "lucide-react"
import { ItemMasterTable } from "./item-master-table"
import { NewItemDialog } from "./new-item-dialog"

interface ItemMaster {
  id: string
  itemCode: string
  drawingNo: string | null
  revision: number
  description: string | null
  totalCost: number
  createdAt: Date
}

import { PageHeader } from "../layout/page-header"
import { FamilySelectionHub, ItemFamily } from "./family-selection-hub"

export function ItemMasterRegistry({ initialItems }: { initialItems: any[] }) {
  const [search, setSearch] = React.useState("")
  const [activeFamily, setActiveFamily] = React.useState<ItemFamily | undefined>()

  const filteredItems = React.useMemo(() => {
    return initialItems.filter(item => {
      const matchesSearch = 
        (item.itemCode?.toLowerCase() || "").includes(search.toLowerCase()) ||
        (item.description?.toLowerCase() || "").includes(search.toLowerCase()) ||
        (item.drawingNo?.toLowerCase() || "").includes(search.toLowerCase())
      
      const matchesFamily = activeFamily ? item.family === activeFamily : true
      
      return matchesSearch && matchesFamily
    })
  }, [initialItems, search, activeFamily])

  return (
    <div className="space-y-10 py-8 px-10">
      <PageHeader 
        tagline="Unified Engineering Registry"
        title="Item Master Repository"
        description="Structured master datasheet for materials, products, and services."
        icon={Plus}
      >
        <Link
          href="/dashboard/item-master/records"
          className="rounded-2xl h-12 bg-white hover:bg-[#17686F]/5 border border-[#17686F]/25 text-[#17686F] shadow-sm font-bold text-xs px-6 flex items-center gap-2.5 cursor-pointer transition-all active:scale-95"
        >
          <ClipboardList className="h-4 w-4" /> Items Record
        </Link>
        <NewItemDialog defaultFamily={activeFamily} customTrigger={
          <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Component
          </div>
        } />
      </PageHeader>

      {/* CORE SELECTION CARDS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between px-2">
            <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Classification Hub</h3>
            {activeFamily && (
                <button 
                    onClick={() => setActiveFamily(undefined)}
                    className="text-[10px] font-bold uppercase tracking-widest text-[#17686F] hover:underline"
                >
                    Show All Units
                </button>
            )}
        </div>
        <FamilySelectionHub onSelect={setActiveFamily} activeFamily={activeFamily} />
      </div>

      {/* REGISTRY CONTENT */}
      <div className="space-y-6">
        <div className="grid grid-cols-12 gap-8 items-center bg-white/40 backdrop-blur-sm p-2 rounded-[2.5rem] border border-white/60">
            {/* SUMMARY STATS (Item Master Sheet View) */}
            <div className="col-span-4 bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col relative overflow-hidden group">
                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#17686F] transform -translate-x-full group-hover:translate-x-0 transition-transform" />
                <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-1">Item Master Sheet</span>
                <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black text-[#1D3534] tracking-tighter">{filteredItems.length}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{activeFamily ? `${activeFamily} Units Found` : 'Total Active Units'}</span>
                </div>
            </div>

            {/* SEARCH BAR */}
            <div className="col-span-8 relative">
                <Search className="absolute left-8 top-1/2 -translate-y-1/2 h-5 w-5 text-[#17686F]/30" />
                <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${activeFamily || 'all'} components by Code or Description...`}
                className="w-full pl-16 pr-24 h-24 bg-white border border-slate-100 rounded-[2rem] text-sm font-bold placeholder:text-slate-300 focus:outline-none focus:ring-4 focus:ring-[#17686F]/5 focus:border-[#17686F]/40 transition-all shadow-sm"
                />
            </div>
        </div>

        <ItemMasterTable items={filteredItems} family={activeFamily} />
      </div>
    </div>
  )
}
