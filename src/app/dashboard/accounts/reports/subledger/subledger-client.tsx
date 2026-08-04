"use client"

import * as React from "react"
import { Calendar as CalendarIcon, Download, Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { getSubledgerSummary, SubledgerSummaryItem } from "@/app/actions/reports"
import { toast } from "sonner"
import { usePreview } from "@/components/shared/preview-context"

import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportSubledgerExcel, ExportOptions } from "@/lib/utils/excel-export"

export function SubledgerClient() {
  const { setPreviewUrl } = usePreview()
  const [startDate, setStartDate] = React.useState<Date>()
  const [endDate, setEndDate] = React.useState<Date>()
  const [loading, setLoading] = React.useState(false)
  const [data, setData] = React.useState<SubledgerSummaryItem[] | null>(null)

  const handleGenerate = async () => {
    setLoading(true)
    try {
      // Pass dates as ISO strings if available, to prevent timezone shifts on the server
      const result = await getSubledgerSummary(
        startDate ? startDate.toISOString() as any : undefined,
        endDate ? endDate.toISOString() as any : undefined
      )
      setData(result)
    } catch (e) {
      toast.error("Failed to generate report")
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = async () => {
    try {
      const url = new URL('/dashboard/accounts/reports/subledger/pdf', window.location.origin)
      if (startDate) url.searchParams.set('startDate', startDate.toISOString())
      if (endDate) url.searchParams.set('endDate', endDate.toISOString())
      
      window.open(url.toString(), '_blank')
    } catch (e) {
      toast.error("Failed to download PDF")
    }
  }

  const handleExcelExport = async (options: ExportOptions) => {
    if (!data) return
    const formattedTxs = data.map((item) => ({
      date: new Date(),
      reference: item.accountNumber,
      description: item.name,
      debit: item.totalDebit,
      credit: item.totalCredit,
      runningBalance: item.closingBalance
    }))
    await exportSubledgerExcel(
      { accountNumber: "SUMMARY", name: "Subledger Summary Report" },
      formattedTxs,
      0,
      {
        ...options,
        startDate: startDate ? startDate.toISOString() : undefined,
        endDate: endDate ? endDate.toISOString() : undefined
      }
    )
  }

  return (
    <div className="space-y-6">
      {/* Filters Section */}
      <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm flex items-end gap-4">
        <div className="w-[200px] space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-widest text-slate-500">Start Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full h-12 justify-start text-left font-medium bg-slate-50 border-transparent",
                  !startDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-[#17686F]" />
                {startDate ? startDate.toLocaleDateString("en-GB") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={setStartDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="w-[200px] space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-widest text-slate-500">End Date</label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full h-12 justify-start text-left font-medium bg-slate-50 border-transparent",
                  !endDate && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-[#17686F]" />
                {endDate ? endDate.toLocaleDateString("en-GB") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={setEndDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex gap-2 items-center">
          <Button 
            onClick={handleGenerate} 
            disabled={loading}
            className="h-12 px-6 bg-[#17686F] hover:bg-[#114b51] text-white rounded-xl shadow-lg shadow-[#17686F]/20"
          >
            <Search className="h-4 w-4 mr-2" />
            {loading ? "Loading..." : "View Report"}
          </Button>
          
          {data && (
            <ExportReportModal
              title="Subledger Report"
              totalRecords={data.length}
              pageSize={50}
              startDate={startDate}
              endDate={endDate}
              onExport={handleExcelExport}
            />
          )}

          <Button 
            onClick={handleDownload} 
            disabled={!data}
            variant="outline"
            className="h-12 px-6 border-slate-200 text-slate-600 rounded-xl hover:bg-slate-50"
          >
            <Download className="h-4 w-4 mr-2 text-[#17686F]" />
            Download PDF
          </Button>
        </div>
      </div>

      {/* Results Section */}
      {data && (
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
          <div className="p-8 text-center border-b border-slate-100">
            <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Subledger Summary</h2>
            {(startDate || endDate) && (
              <p className="text-slate-400 text-sm mt-1">
                {startDate ? startDate.toLocaleDateString("en-GB") : "Start"}
                {" to "}
                {endDate ? endDate.toLocaleDateString("en-GB") : "Present"}
              </p>
            )}
          </div>

          <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-100">
            <div className="col-span-2 px-4">Sub Ledger Code</div>
            <div className="col-span-3">Sub Ledger Name</div>
            <div className="col-span-2 text-right">Opening Balance</div>
            <div className="col-span-1 text-right">Debit</div>
            <div className="col-span-1 text-right">Credit</div>
            <div className="col-span-3 text-right px-4">Closing Balance</div>
          </div>

          <div className="divide-y divide-slate-100/50">
            {data.length === 0 ? (
              <div className="p-8 text-center text-slate-400 font-medium">
                No data found for this period.
              </div>
            ) : (
              Object.entries(
                data.reduce((acc, row) => {
                  const group = row.parentCode ? `${row.parentCode} ${row.parentName || ''}`.trim() : (row.subType || "UNCATEGORIZED");
                  if (!acc[group]) acc[group] = [];
                  acc[group].push(row);
                  return acc;
                }, {} as Record<string, typeof data>)
              ).map(([groupName, rows]) => (
                <React.Fragment key={groupName}>
                  <div className="bg-slate-50/80 px-6 py-3 font-black text-[#17686F] text-xs uppercase tracking-wider border-y border-slate-100">
                    {groupName}
                  </div>
                  {rows.map(row => {
                    const hasActivity = row.totalDebit > 0 || row.totalCredit > 0;
                    const formatLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    const fromParam = startDate ? formatLocal(startDate) : "";
                    const toParam   = endDate   ? formatLocal(endDate)   : "";
                    const href = `/dashboard/accounts/reports/ledger/${row.accountNumber}?from=${fromParam}&to=${toParam}`;

                    return (
                      <div
                        key={row.id}
                        onClick={() => hasActivity && setPreviewUrl(href)}
                        className={`grid grid-cols-12 gap-4 p-4 transition-colors ${
                          hasActivity
                            ? "hover:bg-[#17686F]/5 cursor-pointer group"
                            : "opacity-60"
                        }`}
                      >
                        <div className={`col-span-2 px-4 font-mono font-bold text-[#17686F] ${hasActivity ? "group-hover:underline" : ""}`}>
                          {row.accountNumber}
                        </div>
                        <div className={`col-span-3 font-bold text-slate-700 pl-4 ${hasActivity ? "group-hover:text-[#17686F] transition-colors" : ""}`}>
                          {row.name}
                          {hasActivity && (
                            <span className="ml-1 opacity-0 group-hover:opacity-50 text-[10px] text-[#17686F] transition-opacity">↗</span>
                          )}
                        </div>
                        <div className="col-span-2 text-right font-mono text-[13px] text-slate-600">
                          {row.openingBalance.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
                        </div>
                        <div className="col-span-1 text-right font-mono text-[13px] text-slate-600">
                          {row.totalDebit > 0 ? row.totalDebit.toLocaleString("en-GB", { minimumFractionDigits: 2 }) : "—"}
                        </div>
                        <div className="col-span-1 text-right font-mono text-[13px] text-slate-600">
                          {row.totalCredit > 0 ? row.totalCredit.toLocaleString("en-GB", { minimumFractionDigits: 2 }) : "—"}
                        </div>
                        <div className="col-span-3 text-right px-4 font-mono text-[13px] font-bold text-[#1D3534]">
                          {row.closingBalance.toLocaleString("en-GB", { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                    )
                  })}
                </React.Fragment>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}

