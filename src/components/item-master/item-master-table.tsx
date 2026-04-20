"use client"

import * as React from "react"
import { Eye, Trash2, Check, X, PencilLine } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { deleteItemMaster, updateItemCost } from "@/app/actions/item-master"
import { toast } from "sonner"
import { EditItemDialog } from "./edit-item-dialog"

interface ItemMaster {
  id: string
  itemCode: string
  drawingNo: string | null
  revision: number
  description: string | null
  totalCost: number
  createdAt: Date
}

interface ItemsTableProps {
  items: ItemMaster[]
  searchTerm?: string
}

function RapidCostEdit({ item }: { item: ItemMaster }) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [value, setValue] = React.useState(item.totalCost.toString())
  const [isSaving, setIsSaving] = React.useState(false)

  const handleSave = async () => {
    const numValue = parseFloat(value)
    if (isNaN(numValue)) {
      toast.error("Please enter a valid number")
      return
    }

    if (numValue === item.totalCost) {
      setIsEditing(false)
      return
    }

    setIsSaving(true)
    try {
      await updateItemCost(item.id, numValue)
      toast.success("Cost updated")
      setIsEditing(false)
    } catch (err: unknown) {
      console.error(err)
      toast.error("Failed to update")
    } finally {
      setIsSaving(false)
    }
  }

  if (isEditing) {
    return (
      <div className="flex items-center gap-2 group/edit">
        <input 
          autoFocus
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSave()
            if (e.key === 'Escape') setIsEditing(false)
          }}
          className="w-24 h-8 bg-white border border-[#17686F]/30 rounded-lg px-2 text-sm font-black text-[#17686F] outline-none ring-4 ring-[#17686F]/5"
        />
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-colors disabled:opacity-50"
        >
          <Check className="h-3.5 w-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div 
      onClick={() => setIsEditing(true)}
      className="group/cost flex items-center gap-3 cursor-pointer hover:bg-[#17686F]/5 py-1 px-2 -ml-2 rounded-xl transition-all"
    >
      <span className="text-sm font-black text-[#17686F]">AED {item.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
      <PencilLine className="h-3 w-3 text-[#17686F] opacity-0 group-hover/cost:opacity-40 transition-opacity" />
    </div>
  )
}

export function ItemMasterTable({ items, searchTerm = "" }: ItemsTableProps) {

  const filtered = items.filter(i => 
    i.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.description || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    (i.drawingNo || "").toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this Item Master?")) {
      try {
        await deleteItemMaster(id)
        toast.success("Item Master deleted successfully")
      } catch (error: unknown) {
        console.error(error)
        toast.error((error as Error).message || "Failed to delete item")
      }
    }
  }

  return (
    <div className="space-y-6">

      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-slate-50 bg-slate-50/50 h-20">
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Component Code</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Description</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Drawing & REV</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Production Cost</th>
              <th className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pr-12">Registry Ops</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id} className="group hover:bg-[#F8F9FA] transition-colors border-b border-slate-50 last:border-0">
                <td className="pl-12 h-24">
                  <div className="flex items-center gap-5">
                    <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#17686F]/5 to-[#17686F]/10 text-[#17686F] flex items-center justify-center border border-[#17686F]/10 shadow-sm font-black text-[10px] tracking-tighter">
                      {item.itemCode.substring(0, 3).toUpperCase()}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-bold text-[15px] text-[#1D3534] tracking-tight">{item.itemCode}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Primary Entry</span>
                    </div>
                  </div>
                </td>
                <td className="text-slate-500 font-medium text-sm leading-relaxed max-w-sm truncate">{item.description || "—"}</td>
                <td>
                   <div className="flex flex-col gap-1">
                      <span className="text-sm font-bold text-[#1D3534] tracking-tight">{item.drawingNo || "N/A"}</span>
                      <div className="flex items-center gap-2">
                         <div className="h-1.5 w-1.5 rounded-full bg-[#17686F] opacity-40" />
                         <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">REV {item.revision.toString().padStart(2, '0')}</span>
                      </div>
                   </div>
                </td>
                <td>
                   <RapidCostEdit item={item} />
                </td>
                <td className="pr-12 text-right">
                   <div className="flex items-center justify-end gap-2">
                      <EditItemDialog itemId={item.id} itemCode={item.itemCode} />
                      <Link href={`/dashboard/item-master/${item.id}`}>
                        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl text-slate-300 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
                          <Eye className="h-5 w-5" />
                        </Button>
                      </Link>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleDelete(item.id)}
                        className="h-10 w-10 rounded-xl text-slate-200 hover:text-rose-500 hover:bg-rose-50 transition-all"
                      >
                         <Trash2 className="h-5 w-5" />
                      </Button>
                   </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="py-24 text-center">
                   <div className="flex flex-col items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center">
                         <X className="h-6 w-6 text-slate-200" />
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Null Registry Result</p>
                   </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
