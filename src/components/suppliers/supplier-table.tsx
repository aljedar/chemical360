"use client"

import { useState, useTransition, useMemo, useEffect } from "react"

import { cn, getSupplierClassColor } from "@/lib/utils"
import { getFlagUrl } from "@/lib/countries"
import { Badge } from "@/components/ui/badge"
import { MoreHorizontal, ExternalLink, Mail, Phone, History, Search, X, AlertCircle, Trash2, Calendar, FileEdit, Eye, FilterX, Filter } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"
import { deleteSupplier } from "@/app/actions/supplier"
import { StatusActionDialog } from "./status-action-dialog"
import { DeleteSupplierDialog } from "./delete-supplier-dialog"
import { EditSupplierDialog } from "./edit-supplier-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select"
import { SUPPLIER_CATEGORIES } from "@/lib/constants/supplier-categories"

interface SupplierTableProps {
  suppliers: any[]
  type: "APPROVED" | "CANDIDATE"
}

export function SupplierTable({ suppliers, type }: SupplierTableProps) {
  const [searchQuery, setSearchQuery] = useState("")
  // Default class filter to "WITH_CLASS" to show only vendors with assigned class by default
  const [classFilter, setClassFilter] = useState("WITH_CLASS")
  const [categoryFilter, setCategoryFilter] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState("ALL")
  const [isDeleting, startTransition] = useTransition()

  const availableCategories = useMemo(() => {
    const set = new Set<string>()
    SUPPLIER_CATEGORIES.forEach(c => set.add(c.label))
    suppliers.forEach(s => {
      if (s.category && s.category.trim()) set.add(s.category.trim())
    })
    return Array.from(set).sort()
  }, [suppliers])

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

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(supplier => {
      // 1. Text Search
      if (searchQuery.trim()) {
        const searchLower = searchQuery.toLowerCase()
        const nameMatch = supplier.name?.toLowerCase().includes(searchLower)
        const tagMatch = supplier.tags?.toLowerCase().includes(searchLower)
        const codeMatch = supplier.supplierCode?.toLowerCase().includes(searchLower)
        const categoryMatch = supplier.category?.toLowerCase().includes(searchLower)
        if (!nameMatch && !tagMatch && !codeMatch && !categoryMatch) {
          return false
        }
      }

      // 2. Class Filter (default: WITH_CLASS shows only suppliers with a class assigned)
      if (classFilter === "WITH_CLASS") {
        if (!supplier.class || !supplier.class.trim()) return false
      } else if (classFilter === "UNCLASSIFIED") {
        if (supplier.class && supplier.class.trim()) return false
      } else if (classFilter !== "ALL") {
        if (supplier.class?.toUpperCase() !== classFilter.toUpperCase()) return false
      }

      // 3. Category Filter
      if (categoryFilter !== "ALL") {
        if (supplier.category !== categoryFilter) return false
      }

      // 4. Status Filter
      if (statusFilter !== "ALL") {
        if (supplier.status !== statusFilter) return false
      }

      return true
    })
  }, [suppliers, searchQuery, classFilter, categoryFilter, statusFilter])

  const isFiltered = classFilter !== "ALL" || categoryFilter !== "ALL" || statusFilter !== "ALL" || searchQuery.trim() !== ""

  const handleResetFilters = () => {
    setSearchQuery("")
    setClassFilter("ALL")
    setCategoryFilter("ALL")
    setStatusFilter("ALL")
  }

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
      <div className="px-6 py-4 border-b border-slate-50 flex flex-wrap items-center justify-between gap-3 bg-slate-50/30">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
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

        {/* Filter Controls: Class, Category, Status */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Class Filter (Default: "WITH_CLASS" - Classified only) */}
          <div className="w-[155px]">
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger className="h-10 rounded-xl bg-white border-slate-100 shadow-sm text-[11px] font-bold text-slate-700">
                <SelectValue placeholder="Class" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                <SelectItem value="WITH_CLASS" className="text-xs font-bold text-[#17686F]">
                  Classified (Default)
                </SelectItem>
                <SelectItem value="ALL" className="text-xs font-medium text-slate-700">
                  All Classes (Show All)
                </SelectItem>
                <SelectItem value="A" className="text-xs font-medium">Class A Only</SelectItem>
                <SelectItem value="B" className="text-xs font-medium">Class B Only</SelectItem>
                <SelectItem value="C" className="text-xs font-medium">Class C Only</SelectItem>
                <SelectItem value="UNCLASSIFIED" className="text-xs font-medium text-slate-500">Unclassified Only</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Category Filter */}
          <div className="w-[170px]">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-10 rounded-xl bg-white border-slate-100 shadow-sm text-[11px] font-bold text-slate-700 truncate">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-100 shadow-xl max-h-64">
                <SelectItem value="ALL" className="text-xs font-bold text-slate-800">
                  All Categories
                </SelectItem>
                {availableCategories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-xs font-medium">
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="w-[140px]">
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-10 rounded-xl bg-white border-slate-100 shadow-sm text-[11px] font-bold text-slate-700">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-100 shadow-xl">
                <SelectItem value="ALL" className="text-xs font-bold text-slate-800">
                  All Statuses
                </SelectItem>
                <SelectItem value="ACTIVE" className="text-xs font-medium text-emerald-600">Active</SelectItem>
                <SelectItem value="APPROVED" className="text-xs font-medium text-slate-700">Approved</SelectItem>
                <SelectItem value="ON_TRIAL" className="text-xs font-medium text-indigo-600">On Trial</SelectItem>
                <SelectItem value="ON_HOLD" className="text-xs font-medium text-amber-600">On Hold</SelectItem>
                <SelectItem value="BLOCKED" className="text-xs font-medium text-rose-600">Blocked</SelectItem>
                {type === "CANDIDATE" && (
                  <>
                    <SelectItem value="PENDING_APPROVAL" className="text-xs font-medium text-amber-600">Pending</SelectItem>
                    <SelectItem value="REJECTED" className="text-xs font-medium text-rose-600">Rejected</SelectItem>
                  </>
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Reset Filters / Show All Quick Action */}
          {isFiltered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-10 px-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider text-[#17686F] hover:bg-[#17686F]/10 hover:text-[#17686F]"
              title="Reset all filters and show all vendors"
            >
              <FilterX className="h-3.5 w-3.5 mr-1" />
              Reset
            </Button>
          )}
        </div>

        {/* Counter Badge */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-white rounded-xl border border-slate-100 shadow-sm shrink-0">
          <div className="h-1.5 w-1.5 rounded-full bg-[#17686F] animate-pulse" />
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            {filteredSuppliers.length} of {suppliers.length} {suppliers.length === 1 ? 'Vendor' : 'Vendors'}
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
                      {/* {supplier.tags && (
                        <div className="flex flex-wrap gap-1 mt-2.5">
                          {supplier.tags.split(/[\s,]+/).map((tag: string) => (
                            <span key={tag} className="text-[8px] font-black px-1.5 py-0.5 bg-[#17686F]/5 text-[#17686F] rounded-md border border-[#17686F]/10 uppercase tracking-tight">
                              {tag}
                            </span>
                          ))}
                        </div>
                      )} */}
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
                      <span className="text-xs font-semibold text-slate-700">{supplier.category || "—"}</span>
                      {supplier.class ? (
                        <Badge variant="outline" className={cn("w-fit text-[10px] px-1.5 h-5 font-black", getSupplierClassColor(supplier.class))}>
                          CLASS {supplier.class}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="w-fit text-[9px] px-1.5 h-5 font-bold text-slate-400 border-dashed border-slate-200 bg-slate-50/50">
                          NO CLASS
                        </Badge>
                      )}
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
                      <Link href={`/dashboard/suppliers/${supplier.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all rounded-lg">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <EditSupplierDialog supplier={supplier} />
                      <StatusActionDialog supplier={supplier} />
                      
                      <DeleteSupplierDialog 
                        supplierName={supplier.name}
                        onConfirm={() => handleDelete(supplier.id)}
                        isDeleting={isDeleting}
                      />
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
