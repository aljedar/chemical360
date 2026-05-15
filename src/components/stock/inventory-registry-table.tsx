"use client"

import * as React from "react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"
import { MaterialIntelligenceHub } from "@/components/stock/material-intelligence-hub"
import { Box, Info } from "lucide-react"

export function InventoryRegistryTable({ registry }: { registry: any[] }) {
  const [selectedItemId, setSelectedItemId] = React.useState<string | null>(null)

  const handleRowClick = (itemId: string) => {
    setSelectedItemId(itemId)
  }

  return (
    <>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent border-b border-slate-50 h-16 bg-slate-50/30">
            <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest pl-10 w-32">Code</TableHead>
            <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest">Description</TableHead>
            <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest text-center">Unit</TableHead>
            <TableHead className="text-slate-400 font-black uppercase text-[10px] tracking-widest text-right pr-10">Quantity</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {registry.map((item) => (
            <TableRow 
              key={item.id} 
              onClick={() => handleRowClick(item.id)}
              className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20 cursor-pointer"
            >
              <TableCell className="pl-10">
                <div className="flex flex-col">
                  <span className="font-black text-[11px] text-[#17686F] tracking-tighter group-hover:underline">{item.code}</span>
                  <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
                     <Info className="h-2.5 w-2.5 text-slate-400" />
                     <span className="text-[8px] font-bold text-slate-400 uppercase tracking-tighter">View Intelligence</span>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-bold text-sm text-[#2D3436] tracking-tight">{item.description}</TableCell>
              <TableCell className="text-center font-bold text-[11px] text-slate-400">{item.unit || 'PCS'}</TableCell>
              <TableCell className="text-right pr-10">
                <div className={cn(
                  "inline-flex flex-col items-end px-5 py-2 rounded-2xl border transition-all group-hover:scale-105",
                  item.totalQuantity < 10 ? "bg-rose-50 border-rose-100 text-rose-600 shadow-sm shadow-rose-100" : "bg-slate-50 border-slate-100 text-slate-900"
                )}>
                  <span className="text-lg font-black tracking-tighter leading-none">{(item.totalQuantity || 0).toLocaleString()}</span>
                  {(item.totalQuantity || 0) < 10 && <span className="text-[8px] font-black uppercase tracking-widest mt-1 opacity-60">Low Stock</span>}
                </div>
              </TableCell>
            </TableRow>
          ))}
          {registry.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="h-80 text-center">
                <div className="flex flex-col items-center gap-4 py-12">
                  <div className="h-20 w-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mb-4">
                    <Box className="h-8 w-8 text-slate-200" />
                  </div>
                  <p className="text-[12px] font-black text-slate-300 tracking-[0.3em] uppercase">No Material Registered</p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <MaterialIntelligenceHub 
        itemId={selectedItemId} 
        onClose={() => setSelectedItemId(null)} 
      />
    </>
  )
}
