"use client"

import { useState, useTransition } from "react"
import { cn, getSupplierClassColor } from "@/lib/utils"
import { getFlagUrl } from "@/lib/countries"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, ExternalLink, Mail, Phone, History, Search, X, AlertCircle, Trash2, Calendar, FileEdit } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"
import { deleteSupplier } from "@/app/actions/supplier"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { StatusActionDialog } from "./status-action-dialog"
import { DeleteSupplierDialog } from "./delete-supplier-dialog"

interface SupplierTableProps {
  suppliers: any[]
  type: "APPROVED" | "CANDIDATE"
}

export function SupplierTable({ suppliers, type }: SupplierTableProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [isDeleting, startTransition] = useTransition()

  const handleDelete = async (id: string) => {
    startTransition(async () => {
      await deleteSupplier(id)
    })
  }

  const getStatusDate = (supplier: any) => {
    if (!supplier.auditLogs || supplier.auditLogs.length === 0) {
      return format(new Date(supplier.createdAt), "dd MMM yyyy")
    }
    return format(new Date(supplier.auditLogs[0].createdAt), "dd MMM yyyy")
  }

  const filteredSuppliers = suppliers.filter(supplier => {
    const searchLower = searchQuery.toLowerCase()
    const nameMatch = supplier.name.toLowerCase().includes(searchLower)
    const tagMatch = supplier.tags?.toLowerCase().includes(searchLower)
    const codeMatch = supplier.supplierCode?.toLowerCase().includes(searchLower)
    const categoryMatch = supplier.category?.toLowerCase().includes(searchLower)
    return nameMatch || tagMatch || codeMatch || categoryMatch
  })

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

  const getStatusReason = (supplier: any) => {
    if (supplier.status === "ACTIVE" || supplier.status === "PENDING_APPROVAL") return null
    // Find the latest audit log that matches the current status
    const log = supplier.auditLogs?.find((l: any) => l.toStatus === supplier.status)
    return log?.notes
  }

  return (
    <div className="flex flex-col">
      <div className="px-6 py-4 border-b border-slate-50 flex items-center justify-between gap-4 bg-slate-50/30">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input 
            placeholder="Search by name, tag, or code..." 
            className="pl-10 h-10 bg-white border-slate-100 shadow-sm text-[11px] font-bold focus-visible:ring-[#17686F]/10 focus-visible:border-[#17686F]/20 rounded-xl"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 hover:text-slate-500 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white rounded-xl border border-slate-100 shadow-sm">
           <div className="h-1.5 w-1.5 rounded-full bg-[#17686F] animate-pulse" />
           <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
             {filteredSuppliers.length} {filteredSuppliers.length === 1 ? 'Vendor' : 'Vendors'}
           </span>
        </div>
      </div>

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
            {filteredSuppliers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Search className="h-8 w-8 text-slate-100" />
                    <p className="text-sm font-bold text-slate-300">No vendors matching your search.</p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredSuppliers.map((supplier) => (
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
                      {supplier.tags && (
                        <div className="flex flex-wrap gap-1 mt-2.5">
                          {supplier.tags.split(/[\s,]+/).map((tag: string) => (
                            <span key={tag} className="text-[8px] font-black px-1.5 py-0.5 bg-[#17686F]/5 text-[#17686F] rounded-md border border-[#17686F]/10 uppercase tracking-tight">
                              {tag}
                            </span>
                          ))}
                        </div>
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
                      <Badge variant="outline" className={cn("w-fit text-[10px] px-1.5 h-5 font-black", getSupplierClassColor(supplier.class))}>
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
                    <div className="flex flex-col items-center gap-1">
                      <div className="relative group flex flex-col items-center">
                        <div className={cn("px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border shadow-sm shrink-0 cursor-help transition-all group-hover:scale-105", getStatusColor(supplier.status))}>
                          {formatStatus(supplier.status)}
                        </div>
                        
                        {getStatusReason(supplier) && (
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2.5 hidden group-hover:block z-50 animate-in fade-in zoom-in-95 duration-200 pointer-events-none">
                            <div className="relative">
                              <div className="bg-slate-900/95 backdrop-blur-md text-white text-[10px] font-bold px-3 py-2 rounded-xl shadow-2xl flex items-center gap-2 border border-white/10 w-max whitespace-nowrap shadow-black/50">
                                <AlertCircle className={cn("h-3 w-3 shrink-0", supplier.status === "ON_HOLD" ? "text-amber-400" : "text-rose-400")} />
                                <span>{getStatusReason(supplier)}</span>
                              </div>
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-x-8 border-x-transparent border-t-8 border-t-slate-900/95" />
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 text-[9px] font-bold text-slate-400 uppercase tracking-tighter">
                        <Calendar className="h-2.5 w-2.5" />
                        {getStatusDate(supplier)}
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-5 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <StatusActionDialog supplier={supplier} />
                      
                      <DeleteSupplierDialog 
                        supplierName={supplier.name}
                        onConfirm={() => handleDelete(supplier.id)}
                        isDeleting={isDeleting}
                      />

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 rounded-lg">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48 rounded-xl shadow-xl border-slate-100">
                          <DropdownMenuItem asChild className="rounded-lg focus:bg-slate-50 cursor-pointer">
                            <Link href={`/dashboard/suppliers/${supplier.id}`} className="flex items-center gap-2 py-2">
                              <ExternalLink className="h-4 w-4 text-[#17686F]" />
                              <span className="font-bold text-slate-600">Full Profile</span>
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem className="rounded-lg focus:bg-slate-50 cursor-pointer py-2">
                            <History className="h-4 w-4 text-slate-400" />
                            <span className="font-bold text-slate-600 ml-2">Audit History</span>
                          </DropdownMenuItem>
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
    </div>

  )
}
