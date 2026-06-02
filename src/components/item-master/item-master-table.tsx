"use client"

import * as React from "react"
import { Eye, Trash2, Check, X, PencilLine, TrendingUp, Archive, ShieldCheck, Cog, FileText } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { deleteItemMaster, updateItemCost } from "@/app/actions/item-master"
import { toast } from "sonner"
import { EditItemDialog } from "./edit-item-dialog"

interface ItemMaster {
  id: string
  itemCode: string
  family: string | null
  category: string | null
  type: string | null
  grade: string | null
  thickness: string | null
  drawingNo: string | null
  revision: number
  description: string | null
  totalCost: number
  sellingPrice: number
  clientName: string | null
  overhead: number | null
  createdAt: Date
  updatedAt: Date
}

interface ItemsTableProps {
  items: any[]
  family?: string
  searchTerm?: string
}

function StatusBadge({ type }: { type: 'Added' | 'Updated' }) {
    if (type === 'Updated') {
        return <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-amber-100 shadow-sm">Updated</span>
    }
    return <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-emerald-100 shadow-sm">Added</span>
}

function RapidCostEdit({ item }: { item: any }) {
  const [isEditing, setIsEditing] = React.useState(false)
  const [value, setValue] = React.useState((item.totalCost || 0).toString())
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
      <span className="text-sm font-black text-[#17686F]">AED {(item.totalCost || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
      <PencilLine className="h-3 w-3 text-[#17686F] opacity-0 group-hover/cost:opacity-40 transition-opacity" />
    </div>
  )
}

export function ItemMasterTable({ items, family, searchTerm = "" }: ItemsTableProps) {

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this Registry Entry?")) {
      try {
        await deleteItemMaster(id)
        toast.success("Registry entry deleted")
      } catch (error: unknown) {
        console.error(error)
        toast.error("Deletion failed")
      }
    }
  }

  // Define Headers based on family
  const renderHeaders = () => {
    switch (family) {
      case 'MAT':
        return (
          <>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Family / Category</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Code</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Description</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Status</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Last Modified</th>
          </>
        )
      case 'MAP':
        return (
          <>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Category / Company</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Drawing & REV</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Title (Description)</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Cost / Price</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Overhead</th>
          </>
        )
      case 'PSI':
      case 'CON':
        return (
          <>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Category / Type</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Registry Code</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Item Description</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Unit Cost (AED)</th>
          </>
        )
      case 'SRV':
        return (
          <>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Service Category</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Code</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Description</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Cost / Price</th>
          </>
        )
        case 'EQP':
        return (
            <>
                <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Asset Category</th>
                <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Asset Code</th>
                <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Asset Description</th>
                <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Book Value (Cost)</th>
            </>
        )
      default:
        return (
          <>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pl-12">Component Code</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Description</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Drawing & REV</th>
            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72]">Production Cost</th>
          </>
        )
    }
  }

  // Define cells based on family
  const renderRow = (item: any) => {
    switch (family) {
      case 'MAT':
        return (
          <>
            <td className="pl-12 h-24">
              <div className="flex flex-col">
                <span className="font-bold text-[14px] text-[#1D3534] tracking-tight">{item.family || "MATERIAL"}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{item.category || "RAW MATERIAL"}</span>
              </div>
            </td>
            <td><span className="font-black text-xs text-[#17686F] tracking-tight">{item.itemCode || "N/A"}</span></td>
            <td>
                <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-bold text-[#1D3534] tracking-tight">{item.description}</span>
                    <span className="text-[9px] font-black text-slate-400 uppercase">Specs: {item.grade} | {item.thickness}</span>
                </div>
            </td>
            <td><StatusBadge type="Added" /></td>
            <td>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                {new Date(item.updatedAt || item.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            </td>
          </>
        )
      case 'MAP':
        return (
          <>
            <td className="pl-12 h-24">
              <div className="flex flex-col">
                <span className="font-bold text-[14px] text-[#1D3534] tracking-tight">{item.category || "COMMERCIAL PRODUCT"}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{item.clientName || "JSF INTERNAL"}</span>
              </div>
            </td>
            <td>
                <div className="flex flex-col">
                    <span className="text-sm font-black text-[#17686F] tracking-tight">{item.drawingNo}</span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter">REV {item.revision}</span>
                </div>
            </td>
            <td className="font-bold text-sm text-[#1D3534] tracking-tight">{item.description}</td>
            <td>
                <div className="flex flex-col">
                    <span className="text-sm font-black text-[#17686F]">AED {(item.totalCost || 0).toLocaleString()}</span>
                    <span className="text-[10px] font-bold text-emerald-600">Price: AED {(item.sellingPrice || 0).toLocaleString()}</span>
                </div>
            </td>
            <td>
                <div className="flex items-center gap-2">
                    <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
                    <span className="text-sm font-black text-emerald-600">{(item.overhead || 0).toFixed(0)}%</span>
                </div>
            </td>
          </>
        )
      case 'PSI':
      case 'CON':
        return (
          <>
            <td className="pl-12 h-24">
              <div className="flex flex-col">
                <span className="font-bold text-sm text-[#1D3534] tracking-tight">{item.category}</span>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">{item.type}</span>
              </div>
            </td>
            <td><span className="font-black text-xs text-[#17686F] tracking-tighter">{item.itemCode}</span></td>
            <td className="text-slate-500 font-medium text-sm leading-relaxed max-w-sm truncate">{item.description}</td>
            <td><RapidCostEdit item={item} /></td>
          </>
        )
        case 'EQP':
        return (
            <>
                <td className="pl-12 h-24">
                  <div className="flex flex-col">
                    <span className="font-bold text-sm text-[#1D3534] tracking-tight">{item.category}</span>
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-0.5">Asset Registry</span>
                  </div>
                </td>
                <td><span className="font-black text-xs text-[#17686F] tracking-tighter">{item.itemCode}</span></td>
                <td className="text-slate-500 font-medium text-sm leading-relaxed max-w-sm truncate">{item.description}</td>
                <td><RapidCostEdit item={item} /></td>
            </>
        )
      default:
        return (
          <>
            <td className="pl-12 h-24">
              <div className="flex items-center gap-5">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#17686F]/5 to-[#17686F]/10 text-[#17686F] flex items-center justify-center border border-[#17686F]/10 shadow-sm font-black text-[10px] tracking-tighter">
                  {(item.itemCode || "???").substring(0, 3).toUpperCase()}
                </div>
                <div className="flex flex-col">
                  <span className="font-bold text-[15px] text-[#1D3534] tracking-tight">{item.itemCode}</span>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Legacy Entry</span>
                </div>
              </div>
            </td>
            <td className="text-slate-500 font-medium text-sm leading-relaxed max-w-xs">{item.description || "—"}</td>
            <td>
               <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-[#1D3534] tracking-tight">{item.drawingNo || "N/A"}</span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">REV {(item.revision || 0).toString().padStart(2, '0')}</span>
               </div>
            </td>
            <td><RapidCostEdit item={item} /></td>
          </>
        )
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-slate-50 bg-slate-50/50 h-20">
              {renderHeaders()}
              <th className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] pr-12">Ops Center</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="group hover:bg-[#F8F9FA] transition-colors border-b border-slate-50 last:border-0">
                {renderRow(item)}
                <td className="pr-12 text-right">
                   <div className="flex items-center justify-end gap-2">
                      <EditItemDialog itemId={item.id} itemCode={item.itemCode} />
                      {item.pdfUrl && (
                        <a 
                          href={item.pdfUrl.startsWith('http') || item.pdfUrl.startsWith('/api') ? item.pdfUrl : `/uploads/${item.pdfUrl}`}
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="h-10 w-10 rounded-xl text-[#00E676] hover:bg-emerald-50 flex items-center justify-center transition-all"
                          title="View Blueprint"
                        >
                          <FileText className="h-5 w-5" />
                        </a>
                      )}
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
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="py-24 text-center">
                   <div className="flex flex-col items-center gap-4">
                      <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center">
                         <Archive className="h-6 w-6 text-slate-200" />
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Empty Family Registry</p>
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
