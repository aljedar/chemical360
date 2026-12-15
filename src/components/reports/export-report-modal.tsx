"use client"

import * as React from "react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { FileSpreadsheet, Download, Layers, Filter, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { ExportOptions } from "@/lib/utils/excel-export"

interface ExportReportModalProps {
  title: string
  totalRecords: number
  pageSize?: number
  onExport: (options: ExportOptions) => Promise<void> | void
  triggerClassName?: string
  startDate?: string | Date
  endDate?: string | Date
  asOfDate?: string | Date
}

export function ExportReportModal({
  title,
  totalRecords,
  pageSize = 50,
  onExport,
  triggerClassName,
  startDate,
  endDate,
  asOfDate
}: ExportReportModalProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isExporting, setIsExporting] = useState(false)

  const calculatedPages = Math.max(1, Math.ceil(totalRecords / pageSize))

  const [exportScope, setExportScope] = useState<"all" | "range">("all")
  const [startPage, setStartPage] = useState<number>(1)
  const [endPage, setEndPage] = useState<number>(calculatedPages)
  const [workbookMode, setWorkbookMode] = useState<"multi-tab" | "single-sheet">("multi-tab")

  const handleExport = async () => {
    try {
      setIsExporting(true)
      toast.info(`Preparing ${title} Excel export...`)

      const options: ExportOptions = {
        startDate,
        endDate,
        asOfDate,
        mode: workbookMode,
        pageRange: {
          enabled: exportScope === "range",
          startPage: Math.max(1, Math.min(startPage, calculatedPages)),
          endPage: Math.max(1, Math.min(endPage, calculatedPages)),
          pageSize
        }
      }

      await onExport(options)

      toast.success(`${title} Excel file generated successfully!`)
      setIsOpen(false)
    } catch (err: any) {
      console.error("Export error:", err)
      toast.error(err?.message || "Failed to generate Excel file.")
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button
          className={
            triggerClassName ||
            "rounded-xl h-12 font-bold uppercase tracking-widest text-[11px] px-6 bg-emerald-700 text-white hover:bg-emerald-800 shadow-lg shadow-emerald-700/20 flex items-center gap-2 border-0 cursor-pointer"
          }
        >
          <FileSpreadsheet className="h-4 w-4 text-emerald-200" />
          <span>Export Excel</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-2xl p-0 overflow-hidden">
        {/* Top ERP Header Banner */}
        <div className="bg-gradient-to-r from-[#17686F] via-[#1A777E] to-[#07292A] text-white p-6 border-b border-teal-800/40">
          <div className="flex items-center gap-3 mb-2">
            <div className="h-10 w-10 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-teal-200">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-200/90">
                CHEMICAL 360 LOSSLESS DATA ENGINE
              </span>
              <DialogTitle className="text-xl font-black text-white tracking-tight">
                Export {title}
              </DialogTitle>
            </div>
          </div>
          <DialogDescription className="text-teal-100/80 text-xs font-medium pl-1">
            Configure spreadsheet scope, page ranges, and workbook formatting options.
          </DialogDescription>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6">
          {/* Section 1: Export Scope */}
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-[#17686F]" />
              <span>Record Scope &amp; Pagination</span>
            </label>

            <div className="grid grid-cols-1 gap-2.5">
              {/* Option A: All Pages */}
              <div
                onClick={() => setExportScope("all")}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  exportScope === "all"
                    ? "bg-teal-50/60 border-[#17686F] ring-2 ring-[#17686F]/20"
                    : "bg-slate-50/50 border-slate-200 hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <span>Export Complete Report</span>
                    <span className="bg-[#17686F]/10 text-[#17686F] text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                      Recommended
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 font-medium">
                    Exports all {totalRecords} records across all {calculatedPages} page(s).
                  </div>
                </div>
                <div
                  className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                    exportScope === "all"
                      ? "bg-[#17686F] border-[#17686F] text-white"
                      : "border-slate-300 bg-white"
                  }`}
                >
                  {exportScope === "all" && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
              </div>

              {/* Option B: Custom Page Range */}
              <div
                onClick={() => setExportScope("range")}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                  exportScope === "range"
                    ? "bg-teal-50/60 border-[#17686F] ring-2 ring-[#17686F]/20"
                    : "bg-slate-50/50 border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Custom Page Range</div>
                    <div className="text-[11px] text-slate-500 font-medium">
                      Specify specific page range to export (100% field complete).
                    </div>
                  </div>
                  <div
                    className={`h-5 w-5 rounded-full border flex items-center justify-center ${
                      exportScope === "range"
                        ? "bg-[#17686F] border-[#17686F] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {exportScope === "range" && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </div>
                </div>

                {/* Range Inputs */}
                {exportScope === "range" && (
                  <div className="mt-3 pt-3 border-t border-teal-200/60 grid grid-cols-2 gap-3" onClick={(e) => e.stopPropagation()}>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-600 tracking-wider">
                        From Page
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={calculatedPages}
                        value={startPage}
                        onChange={(e) => setStartPage(Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-mono text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#17686F]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-600 tracking-wider">
                        To Page
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={calculatedPages}
                        value={endPage}
                        onChange={(e) => setEndPage(Math.min(calculatedPages, parseInt(e.target.value) || 1))}
                        className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-300 bg-white font-mono text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#17686F]"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 2: Workbook Formatting */}
          <div className="space-y-3">
            <label className="text-[11px] font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
              <Layers className="h-3.5 w-3.5 text-[#17686F]" />
              <span>Workbook Structure</span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setWorkbookMode("multi-tab")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  workbookMode === "multi-tab"
                    ? "bg-[#17686F] text-white border-[#17686F] shadow-md"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-bold">Multi-Tab Sheet</div>
                <div className="text-[10px] opacity-80 mt-0.5">Summary + Detail Tabs</div>
              </button>
              <button
                type="button"
                onClick={() => setWorkbookMode("single-sheet")}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  workbookMode === "single-sheet"
                    ? "bg-[#17686F] text-white border-[#17686F] shadow-md"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="text-xs font-bold">Single Sheet</div>
                <div className="text-[10px] opacity-80 mt-0.5">All Data in 1 Tab</div>
              </button>
            </div>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setIsOpen(false)}
            disabled={isExporting}
            className="rounded-xl font-bold text-xs text-slate-600 hover:bg-slate-200/60"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleExport}
            disabled={isExporting}
            className="rounded-xl font-bold text-xs bg-[#17686F] text-white hover:bg-[#13545A] px-6 shadow-md shadow-[#17686F]/20 flex items-center gap-2 cursor-pointer"
          >
            {isExporting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-teal-200" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4 text-teal-200" />
                <span>Generate Excel</span>
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
