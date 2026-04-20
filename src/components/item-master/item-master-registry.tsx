"use client"

import * as React from "react"
import { Search, Plus } from "lucide-react"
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

export function ItemMasterRegistry({ initialItems }: { initialItems: ItemMaster[] }) {
  const [search, setSearch] = React.useState("")

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Unified Item Registry"
        title="Master Repository"
        description="Technical blueprint & specification center for ARC manufacturing operations."
      >
        <NewItemDialog customTrigger={
          <div className="rounded-2xl h-14 bg-gradient-to-br from-[#17686F] to-[#07292A] hover:shadow-xl hover:shadow-[#17686F]/20 text-white font-bold uppercase tracking-[0.2em] text-[10px] px-10 flex items-center gap-4 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Component
          </div>
        } />
      </PageHeader>

      {/* STATS & SEARCH SECTION */}
      <div className="grid grid-cols-12 gap-8 items-center bg-white/40 backdrop-blur-sm p-2 rounded-[2.5rem] border border-white/60">
         <div className="col-span-4 bg-white p-8 rounded-[2rem] border border-slate-100 shadow-sm flex flex-col relative overflow-hidden group">
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#17686F] transform -translate-x-full group-hover:translate-x-0 transition-transform" />
            <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F] mb-1">Active Blueprints</span>
            <div className="flex items-baseline gap-2">
               <span className="text-4xl font-black text-[#1D3534] tracking-tighter">{initialItems.length}</span>
               <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Total Stock Units</span>
            </div>
         </div>

         {/* SEARCH BAR */}
         <div className="col-span-8 relative">
            <Search className="absolute left-8 top-1/2 -translate-y-1/2 h-5 w-5 text-[#17686F]/30" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by Code, Description, or Drawing Number..."
              className="w-full pl-16 pr-24 h-24 bg-white border border-slate-100 rounded-[2rem] text-sm font-bold placeholder:text-slate-300 focus:outline-none focus:ring-4 focus:ring-[#17686F]/5 focus:border-[#17686F]/40 transition-all shadow-sm"
            />
            <div className="absolute right-8 top-1/2 -translate-y-1/2 flex items-center gap-3 px-4 py-2 bg-slate-50 rounded-xl border border-slate-100">
               <div className="h-2 w-2 rounded-full bg-[#17686F] animate-pulse" />
               <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Live Search</span>
            </div>
         </div>
      </div>

      <ItemMasterTable items={initialItems} searchTerm={search} />
    </div>
  )
}
