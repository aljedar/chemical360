"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ClipboardList,
  Download,
  Eye,
  History,
  Printer,
  Search,
} from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"

export interface ItemRecordRow {
  id: string
  itemCode: string
  family: string | null
  category: string | null
  type: string | null
  unit: string | null
  grade: string | null
  thickness: string | null
  drawingNo: string | null
  revision: number
  description: string | null
  totalCost: number
  sellingPrice: number
  isNonSellable: boolean
  isDeleted: boolean
  stockOnHand: number
  poCount: number
  movementCount: number
  createdAt: string
  updatedAt: string
}

const FAMILY_LABELS: Record<string, string> = {
  ALL: "All Families",
  MAT: "Material",
  MPR: "Manufactured",
  PSI: "Purchased Std",
  CON: "Consumable",
  SRV: "Service",
  EQP: "Equipment",
}

const FAMILY_OPTIONS = ["ALL", "MAT", "MPR", "PSI", "CON", "SRV", "EQP"] as const

function csvEscape(value: string | number | null | undefined): string {
  const str = value == null ? "" : String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

function formatUaeDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return "-"
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Dubai",
  })
}

export function ItemsRecordClient({ items }: { items: ItemRecordRow[] }) {
  const [search, setSearch] = React.useState("")
  const [familyFilter, setFamilyFilter] = React.useState<string>("ALL")
  const [statusFilter, setStatusFilter] = React.useState<"ACTIVE" | "ALL" | "ARCHIVED">("ACTIVE")

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    return items.filter((item) => {
      if (statusFilter === "ACTIVE" && item.isDeleted) return false
      if (statusFilter === "ARCHIVED" && !item.isDeleted) return false
      if (familyFilter !== "ALL" && item.family !== familyFilter) return false
      if (!q) return true
      return (
        (item.itemCode || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q) ||
        (item.type || "").toLowerCase().includes(q) ||
        (item.grade || "").toLowerCase().includes(q) ||
        (item.drawingNo || "").toLowerCase().includes(q)
      )
    })
  }, [items, search, familyFilter, statusFilter])

  const activeCount = React.useMemo(
    () => items.filter((i) => !i.isDeleted).length,
    [items]
  )
  const totalStock = React.useMemo(
    () => filtered.reduce((sum, i) => sum + (i.stockOnHand || 0), 0),
    [filtered]
  )
  const totalInventoryValue = React.useMemo(
    () => filtered.reduce((sum, i) => sum + (i.stockOnHand || 0) * (i.totalCost || 0), 0),
    [filtered]
  )

  const handleExportCsv = () => {
    const headers = [
      "Item Code",
      "Family",
      "Category",
      "Type",
      "Description",
      "Grade",
      "Thickness",
      "Drawing No",
      "Rev",
      "Unit",
      "Cost (AED)",
      "Selling Price (AED)",
      "Stock On Hand",
      "Status",
      "Last Modified (UAE)",
    ]

    const rows = filtered.map((item) =>
      [
        item.itemCode,
        item.family || "",
        item.category || "",
        item.type || "",
        item.description || "",
        item.grade || "",
        item.thickness || "",
        item.drawingNo || "",
        item.revision,
        item.unit || "",
        item.totalCost.toFixed(2),
        item.sellingPrice.toFixed(2),
        item.stockOnHand,
        item.isDeleted ? "Archived" : "Active",
        formatUaeDate(item.updatedAt),
      ]
        .map(csvEscape)
        .join(",")
    )

    const csv = "\uFEFF" + [headers.map(csvEscape).join(","), ...rows].join("\r\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    const stamp = new Date().toISOString().slice(0, 10)
    a.href = url
    a.download = `chemical360-items-record-${stamp}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-8 py-8 px-6 lg:px-10">
      <PageHeader
        tagline="Unified Engineering Registry"
        title="Items Record"
        description="Consolidated master record of all cataloged items, specifications, pricing, and stock on hand."
        icon={ClipboardList}
      >
        <div className="flex flex-wrap items-center gap-3 print:hidden">
          <Link
            href="/dashboard/item-master"
            className="h-11 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#17686F] font-bold text-xs px-5 flex items-center gap-2 shadow-sm transition-all"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Repository
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-11 rounded-2xl border border-[#17686F]/25 bg-white hover:bg-[#17686F]/5 text-[#17686F] font-bold text-xs px-5 flex items-center gap-2 shadow-sm transition-all cursor-pointer"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-11 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold text-xs px-6 flex items-center gap-2 shadow-lg shadow-[#17686F]/20 transition-all cursor-pointer"
          >
            <Printer className="h-4 w-4" /> Print Record
          </button>
        </div>
      </PageHeader>

      {/* SUMMARY METRICS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            Showing Records
          </span>
          <div className="text-3xl font-black text-[#1e1b4b] mt-2 tabular-nums">
            {filtered.length}
          </div>
        </div>
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]">
            Active Catalog Items
          </span>
          <div className="text-3xl font-black text-[#17686F] mt-2 tabular-nums">
            {activeCount}
          </div>
        </div>
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            Total Stock On Hand
          </span>
          <div className="text-3xl font-black text-slate-900 mt-2 tabular-nums">
            {totalStock.toLocaleString("en-US", { maximumFractionDigits: 2 })}
          </div>
        </div>
        <div className="bg-white rounded-3xl border border-slate-100 p-6 shadow-sm">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            Stock Valuation (AED)
          </span>
          <div className="text-3xl font-black text-slate-900 mt-2 tabular-nums">
            {totalInventoryValue.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </div>
        </div>
      </div>

      {/* FILTER BAR */}
      <div className="bg-white rounded-3xl border border-slate-100 p-5 shadow-sm space-y-4 print:hidden">
        <div className="flex flex-col lg:flex-row lg:items-center gap-4 justify-between">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by item code, description, category, grade, or drawing no..."
              className="w-full h-11 pl-11 pr-4 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#17686F]/40"
            />
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100/80 p-1 rounded-2xl w-fit">
            {(["ACTIVE", "ALL", "ARCHIVED"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-4 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all cursor-pointer ${
                  statusFilter === status
                    ? "bg-white text-[#17686F] shadow-sm"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {status === "ACTIVE" ? "Active" : status === "ALL" ? "All" : "Archived"}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {FAMILY_OPTIONS.map((fam) => (
            <button
              key={fam}
              type="button"
              onClick={() => setFamilyFilter(fam)}
              className={`px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer ${
                familyFilter === fam
                  ? "bg-[#17686F] text-white border-[#17686F] shadow-sm"
                  : "bg-white text-slate-500 border-slate-200 hover:border-[#17686F]/40 hover:text-[#17686F]"
              }`}
            >
              {FAMILY_LABELS[fam]}
            </button>
          ))}
        </div>
      </div>

      {/* MASTER RECORD TABLE */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70">
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">#</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Item Code</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Family / Category</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Description</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Unit</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Cost (AED)</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Selling (AED)</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right">Stock</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Status</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Updated</th>
                <th className="py-4 px-5 text-[10px] font-black uppercase tracking-widest text-slate-400 text-right print:hidden">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-16 text-center text-xs font-bold text-slate-400">
                    No item records found matching the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-4 px-5 text-xs font-bold text-slate-400 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-4 px-5">
                      <Link
                        href={`/dashboard/item-master/${item.id}`}
                        className="text-xs font-black text-[#17686F] hover:underline whitespace-nowrap"
                      >
                        {item.itemCode}
                      </Link>
                      {item.revision > 0 && (
                        <span className="ml-2 text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">
                          R{item.revision}
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-700">
                        {item.family || "-"}
                      </div>
                      <div className="text-[11px] font-medium text-slate-400">
                        {[item.category, item.type].filter(Boolean).join(" · ") || "-"}
                      </div>
                    </td>
                    <td className="py-4 px-5 max-w-xs">
                      <div className="text-xs font-bold text-slate-800">
                        {item.description || "-"}
                      </div>
                      {(item.grade || item.thickness || item.drawingNo) && (
                        <div className="text-[10px] font-medium text-slate-400 mt-0.5">
                          {[
                            item.grade ? `Grade: ${item.grade}` : null,
                            item.thickness ? `Thk: ${item.thickness}` : null,
                            item.drawingNo ? `Dwg: ${item.drawingNo}` : null,
                          ]
                            .filter(Boolean)
                            .join(" | ")}
                        </div>
                      )}
                    </td>
                    <td className="py-4 px-5 text-xs font-bold text-slate-600 uppercase">
                      {item.unit || "-"}
                    </td>
                    <td className="py-4 px-5 text-xs font-bold text-slate-700 text-right tabular-nums whitespace-nowrap">
                      {item.totalCost.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-4 px-5 text-xs font-bold text-slate-700 text-right tabular-nums whitespace-nowrap">
                      {item.isNonSellable
                        ? "N/A"
                        : item.sellingPrice.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                    </td>
                    <td className="py-4 px-5 text-xs font-black text-slate-900 text-right tabular-nums">
                      {item.stockOnHand.toLocaleString("en-US", { maximumFractionDigits: 2 })}
                    </td>
                    <td className="py-4 px-5">
                      {item.isDeleted ? (
                        <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-rose-50 text-rose-600 border border-rose-100">
                          Archived
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 border border-emerald-100">
                          Active
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5 text-[11px] font-semibold text-slate-500 whitespace-nowrap">
                      {formatUaeDate(item.updatedAt)}
                    </td>
                    <td className="py-4 px-5 text-right print:hidden">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/dashboard/item-master/${item.id}`}
                          title="View Datasheet"
                          className="h-8 w-8 rounded-xl border border-slate-200 bg-white hover:border-[#17686F]/40 hover:text-[#17686F] text-slate-500 inline-flex items-center justify-center transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/dashboard/item-master/${item.id}/history`}
                          title="View Item History"
                          className="h-8 w-8 rounded-xl border border-slate-200 bg-white hover:border-[#17686F]/40 hover:text-[#17686F] text-slate-500 inline-flex items-center justify-center transition-colors"
                        >
                          <History className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
