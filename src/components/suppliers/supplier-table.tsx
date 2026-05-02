"use client"

import { cn } from "@/lib/utils"
import { getFlagUrl } from "@/lib/countries"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, ExternalLink, Mail, Phone, History, CheckCircle2, AlertCircle, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { StatusActionDialog } from "./status-action-dialog"

interface SupplierTableProps {
  suppliers: any[]
  type: "APPROVED" | "CANDIDATE"
}

export function SupplierTable({ suppliers, type }: SupplierTableProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "bg-emerald-50 text-emerald-600 border-emerald-100"
      case "PENDING_APPROVAL": return "bg-amber-50 text-amber-600 border-amber-100"
      case "ON_TRIAL": return "bg-indigo-50 text-indigo-600 border-indigo-100"
      case "REJECTED": return "bg-rose-50 text-rose-600 border-rose-100"
      case "BLOCKED": return "bg-slate-100 text-slate-600 border-slate-200"
      case "ON_HOLD": return "bg-orange-50 text-orange-600 border-orange-100"
      default: return "bg-slate-50 text-slate-500 border-slate-100"
    }
  }

  const formatStatus = (status: string) => {
    return status.split('_').map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(' ')
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-50 bg-slate-50/50">
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Supplier Detail</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Country</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Category & Class</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400">Contact Info</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Status</th>
            <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {suppliers.length === 0 ? (
            <tr>
              <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                No suppliers found in this list.
              </td>
            </tr>
          ) : (
            suppliers.map((supplier) => (
              <tr key={supplier.id} className="group hover:bg-slate-50/50 transition-colors">
                <td className="px-6 py-5">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900 group-hover:text-[#17686F] transition-colors">
                      {supplier.name}
                    </span>
                    <span className="text-[10px] font-black text-slate-400 tracking-tighter mt-0.5">
                      ID# {supplier.supplierCode || "PENDING"}
                    </span>
                    {supplier.auditReferenceNo && (
                      <span className="text-[9px] font-bold text-[#17686F]/70 mt-1">
                         Audit Ref: {supplier.auditReferenceNo}
                      </span>
                    )}
                  </div>
                </td>
                
                <td className="px-6 py-5">
                  <div className="flex items-center gap-2 bg-slate-50 w-fit px-2 py-1 rounded-lg border border-slate-100">
                    <img 
                      src={getFlagUrl(supplier.country)} 
                      alt={supplier.country} 
                      className="h-3 w-4 object-cover rounded-[1px]"
                    />
                    <span className="text-xs font-bold text-slate-600">{supplier.country}</span>
                  </div>
                </td>

                <td className="px-6 py-5">
                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-slate-700">{supplier.category}</span>
                    <Badge variant="outline" className="w-fit text-[10px] px-1.5 h-5 font-black bg-indigo-50/50 text-indigo-700 border-indigo-100">
                      CLASS {supplier.class}
                    </Badge>
                  </div>
                </td>

                <td className="px-6 py-5">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 text-slate-500">
                      <Mail className="h-3 w-3" />
                      <span className="text-xs truncate max-w-[150px]">{supplier.email || "-"}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <Phone className="h-3 w-3" />
                      <span className="text-xs tracking-tight">{supplier.phone || "-"}</span>
                    </div>
                  </div>
                </td>

                <td className="px-6 py-5">
                  <div className="flex justify-center">
                    <div className={cn("px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border shadow-sm", getStatusColor(supplier.status))}>
                      {formatStatus(supplier.status)}
                    </div>
                  </div>
                </td>

                <td className="px-6 py-5 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <StatusActionDialog supplier={supplier} mode={type === "CANDIDATE" ? "CANDIDATE" : "APPROVED"} />
                    
                    <DropdownMenu>
                      <DropdownMenuTrigger className="h-8 w-8 rounded-lg text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all flex items-center justify-center border-none outline-none">
                        <MoreHorizontal className="h-4 w-4" />
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48 rounded-[1.2rem] border-slate-100 p-2 shadow-2xl bg-white/80 backdrop-blur-xl">
                        <div className="text-[10px] font-black text-slate-400 px-3 py-2 uppercase tracking-widest border-b border-slate-50 mb-1">Options</div>
                        
                        <Link href={`/dashboard/suppliers/${supplier.id}`}>
                          <DropdownMenuItem className="rounded-xl text-xs font-bold text-slate-600 focus:bg-[#17686F]/5 focus:text-[#17686F] cursor-pointer gap-3 px-3 py-2.5 transition-all">
                             <ExternalLink className="h-4 w-4 opacity-50" /> View Profile
                          </DropdownMenuItem>
                        </Link>

                        <Link href={`/dashboard/suppliers/${supplier.id}/history`}>
                          <DropdownMenuItem className="rounded-xl text-xs font-bold text-slate-600 focus:bg-[#17686F]/5 focus:text-[#17686F] cursor-pointer gap-3 px-3 py-2.5 transition-all">
                             <History className="h-4 w-4 opacity-50" /> Audit History
                          </DropdownMenuItem>
                        </Link>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
