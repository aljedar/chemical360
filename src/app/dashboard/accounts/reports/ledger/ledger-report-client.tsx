"use client"

import * as React from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import {
  BookOpen,
  Calendar as CalendarIcon,
  Download,
  FileSpreadsheet,
  Printer,
  Scale,
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Filter,
  CheckCircle2,
  FileText,
  Building2,
  ExternalLink,
  AlertCircle
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import type { LedgerAccountOption, LedgerDrillDownResult } from "@/app/actions/reports"
import { exportAccountLedgerExcel } from "@/lib/utils/excel-export"
import Link from "next/link"

interface LedgerReportClientProps {
  accounts: LedgerAccountOption[]
  initialData: LedgerDrillDownResult | null
  initialAccountCode: string
  initialStartDate?: string
  initialEndDate?: string
  initialFy?: string
}

function fmt(n: number) {
  return Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function LedgerReportClient({
  accounts,
  initialData,
  initialAccountCode,
  initialStartDate,
  initialEndDate,
  initialFy = "ALL",
}: LedgerReportClientProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const [selectedAccount, setSelectedAccount] = React.useState<string>(initialAccountCode || (accounts[0]?.accountNumber ?? ""))
  const [activeFy, setActiveFy] = React.useState<string>(initialFy)
  const [startDate, setStartDate] = React.useState<Date | undefined>(
    initialStartDate
      ? new Date(initialStartDate)
      : initialFy === "ALL"
      ? new Date("2020-01-01")
      : new Date("2026-01-01")
  )
  const [endDate, setEndDate] = React.useState<Date | undefined>(
    initialEndDate
      ? new Date(initialEndDate)
      : initialFy === "ALL"
      ? new Date("2030-12-31")
      : new Date("2026-12-31")
  )
  const [searchFilter, setSearchFilter] = React.useState("")
  const [isExportingExcel, setIsExportingExcel] = React.useState(false)

  // Quick Financial Year / Period presets
  const handleSelectFy = (fy: string) => {
    setActiveFy(fy)
    let start: Date
    let end: Date

    if (fy === "ALL") {
      start = new Date("2020-01-01")
      end = new Date("2030-12-31")
    } else if (fy === "FY2026") {
      start = new Date("2026-01-01")
      end = new Date("2026-12-31")
    } else if (fy === "FY2025") {
      start = new Date("2025-01-01")
      end = new Date("2025-12-31")
    } else if (fy === "THIS_MONTH") {
      const now = new Date()
      start = new Date(now.getFullYear(), now.getMonth(), 1)
      end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    } else if (fy === "LAST_MONTH") {
      const now = new Date()
      start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      end = new Date(now.getFullYear(), now.getMonth(), 0)
    } else {
      return
    }

    setStartDate(start)
    setEndDate(end)
    applyFilters(selectedAccount, start, end, fy)
  }

  const applyFilters = (accCode: string, sDate?: Date, eDate?: Date, fyTag?: string) => {
    const params = new URLSearchParams()
    if (accCode) params.set("accountCode", accCode)
    if (sDate) params.set("startDate", format(sDate, "yyyy-MM-dd"))
    if (eDate) params.set("endDate", format(eDate, "yyyy-MM-dd"))
    if (fyTag) params.set("fy", fyTag)
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleAccountChange = (code: string) => {
    setSelectedAccount(code)
    applyFilters(code, startDate, endDate, activeFy)
  }

  const handleCustomDateApply = (start?: Date, end?: Date) => {
    setActiveFy("CUSTOM")
    applyFilters(selectedAccount, start, end, "CUSTOM")
  }

  const handleDownloadPDF = () => {
    if (!selectedAccount) {
      toast.error("Please select an account first")
      return
    }
    const url = new URL("/dashboard/accounts/reports/ledger/pdf", window.location.origin)
    url.searchParams.set("accountCode", selectedAccount)
    if (startDate) url.searchParams.set("startDate", format(startDate, "yyyy-MM-dd"))
    if (endDate) url.searchParams.set("endDate", format(endDate, "yyyy-MM-dd"))
    if (activeFy) url.searchParams.set("fy", activeFy)
    window.open(url.toString(), "_blank")
  }

  const handleDownloadAllPDF = () => {
    const url = new URL("/dashboard/accounts/reports/ledger/pdf", window.location.origin)
    url.searchParams.set("accountCode", "ALL")
    if (startDate) url.searchParams.set("startDate", format(startDate, "yyyy-MM-dd"))
    if (endDate) url.searchParams.set("endDate", format(endDate, "yyyy-MM-dd"))
    if (activeFy) url.searchParams.set("fy", activeFy)
    window.open(url.toString(), "_blank")
  }

  const handleExportExcel = async () => {
    if (!initialData) {
      toast.error("No account ledger data to export")
      return
    }
    setIsExportingExcel(true)
    try {
      await exportAccountLedgerExcel(
        {
          accountNumber: initialData.accountCode,
          name: initialData.accountName,
          type: initialData.accountType,
        },
        initialData.lines,
        initialData.openingBalance,
        {
          startDate: startDate ? format(startDate, "yyyy-MM-dd") : undefined,
          endDate: endDate ? format(endDate, "yyyy-MM-dd") : undefined,
        }
      )
      toast.success("Account ledger exported to Excel")
    } catch (e) {
      console.error(e)
      toast.error("Failed to export Excel")
    } finally {
      setIsExportingExcel(false)
    }
  }

  // Filter accounts for the dropdown search
  const filteredAccounts = React.useMemo(() => {
    if (!searchFilter.trim()) return accounts
    const q = searchFilter.toLowerCase()
    return accounts.filter(
      (a) => a.accountNumber.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
    )
  }, [accounts, searchFilter])

  // Group accounts by type
  const groupedAccounts = React.useMemo(() => {
    const map = new Map<string, LedgerAccountOption[]>()
    for (const a of filteredAccounts) {
      const type = a.type || "OTHER"
      if (!map.has(type)) map.set(type, [])
      map.get(type)!.push(a)
    }
    return map
  }, [filteredAccounts])

  const isDebitNormal = initialData ? ["ASSET", "EXPENSE"].includes(initialData.accountType) : true
  const openingDrCr = initialData
    ? initialData.openingBalance >= 0
      ? isDebitNormal ? "DR" : "CR"
      : isDebitNormal ? "CR" : "DR"
    : "DR"
  const closingDrCr = initialData
    ? initialData.closingBalance >= 0
      ? isDebitNormal ? "DR" : "CR"
      : isDebitNormal ? "CR" : "DR"
    : "DR"
  const netMovement = initialData ? initialData.totalDebit - initialData.totalCredit : 0

  return (
    <div className="space-y-6">
      {/* Top Filter and Controls Bar */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-200/20 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Account Selector + Full General Ledger Button */}
          <div className="flex-1 min-w-[280px] max-w-2xl">
            <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 mb-1.5 block">
              Select Ledger Account
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="flex-1">
                <Select value={selectedAccount} onValueChange={handleAccountChange}>
                  <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-slate-200 font-bold text-slate-700">
                    <SelectValue placeholder="Choose an account to reconcile..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-[350px]">
                    {Array.from(groupedAccounts.entries()).map(([type, accs]) => (
                      <SelectGroup key={type}>
                        <SelectLabel className="font-black text-[10px] tracking-wider uppercase text-[#17686F] bg-slate-50 py-1">
                          {type} ACCOUNTS
                        </SelectLabel>
                        {accs.map((acc) => (
                          <SelectItem key={acc.id} value={acc.accountNumber} className="font-medium text-xs py-2">
                            <span className="font-mono font-bold text-slate-800 mr-2">{acc.accountNumber}</span>
                            <span>{acc.name}</span>
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Full General Ledger (PDF) Button */}
              <Button
                type="button"
                onClick={handleDownloadAllPDF}
                variant="outline"
                className="h-12 px-5 rounded-xl border-[#17686F]/30 bg-slate-50/50 hover:bg-[#17686F]/10 text-[#17686F] font-bold text-xs uppercase tracking-wider gap-2 shrink-0 shadow-sm transition-all"
                title="Download consolidated PDF for all accounts with movements in this period"
              >
                <BookOpen className="h-4 w-4 text-[#17686F]" />
                Full General Ledger (PDF)
              </Button>
            </div>
          </div>

          {/* Action Export Buttons */}
          <div className="flex items-center gap-3 self-end lg:self-auto">
            <Button
              onClick={handleDownloadPDF}
              className="h-12 px-6 rounded-xl bg-[#17686F] hover:bg-[#0D3B3F] text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-[#17686F]/20 gap-2"
            >
              <Printer className="h-4 w-4" /> Download PDF Report
            </Button>
            <Button
              onClick={handleExportExcel}
              disabled={isExportingExcel || !initialData}
              variant="outline"
              className="h-12 px-5 rounded-xl border-emerald-200 text-emerald-700 hover:bg-emerald-50 font-bold text-xs uppercase tracking-wider gap-2"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              {isExportingExcel ? "Exporting..." : "Excel"}
            </Button>
          </div>
        </div>

        {/* Financial Year & Date Range Strip */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          {/* Quick Financial Year Presets */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1">
              Financial Year:
            </span>
            <button
              onClick={() => handleSelectFy("ALL")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeFy === "ALL"
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              )}
            >
              All Time
            </button>
            <button
              onClick={() => handleSelectFy("FY2026")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeFy === "FY2026"
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              )}
            >
              FY 2026
            </button>
            <button
              onClick={() => handleSelectFy("FY2025")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeFy === "FY2025"
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              )}
            >
              FY 2025
            </button>
            <button
              onClick={() => handleSelectFy("THIS_MONTH")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeFy === "THIS_MONTH"
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              )}
            >
              This Month
            </button>
            <button
              onClick={() => handleSelectFy("LAST_MONTH")}
              className={cn(
                "px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeFy === "LAST_MONTH"
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-slate-100 hover:bg-slate-200 text-slate-600"
              )}
            >
              Last Month
            </button>
          </div>

          {/* Date Pickers */}
          <div className="flex items-center gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="h-10 text-xs font-bold bg-slate-50 border-slate-200 gap-2 px-3.5"
                >
                  <CalendarIcon className="h-3.5 w-3.5 text-[#17686F]" />
                  {startDate ? format(startDate, "dd/MM/yyyy") : "Start Date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={(d) => {
                    setStartDate(d)
                    if (d) handleCustomDateApply(d, endDate)
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            <span className="text-slate-400 font-bold text-xs">to</span>

            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="h-10 text-xs font-bold bg-slate-50 border-slate-200 gap-2 px-3.5"
                >
                  <CalendarIcon className="h-3.5 w-3.5 text-[#17686F]" />
                  {endDate ? format(endDate, "dd/MM/yyyy") : "End Date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="end">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={(d) => {
                    setEndDate(d)
                    if (d) handleCustomDateApply(startDate, d)
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      </div>

      {/* Account KPI Strip */}
      {initialData && (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Opening Balance</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-slate-400">{openingDrCr}</span>
              <span className="text-xl font-black text-slate-800 tracking-tight">
                {fmt(initialData.openingBalance)}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">As of {startDate ? format(startDate, "dd/MM/yyyy") : "start"}</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-1">Period Debits</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-slate-400">AED</span>
              <span className="text-xl font-black text-emerald-600 tracking-tight">
                {fmt(initialData.totalDebit)}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Total cash/voucher receipts</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black uppercase tracking-widest text-rose-600 mb-1">Period Credits</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-slate-400">AED</span>
              <span className="text-xl font-black text-rose-600 tracking-tight">
                {fmt(initialData.totalCredit)}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">Total payments/vouchers</p>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm relative overflow-hidden">
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Net Movement</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-slate-400">AED</span>
              <span className="text-xl font-black text-slate-800 tracking-tight">
                {fmt(netMovement)}
              </span>
            </div>
            <p className="text-[10px] text-slate-400 mt-1">{initialData.lines.length} transaction entries</p>
          </div>

          <div className="bg-gradient-to-br from-[#17686F] to-[#0D3B3F] rounded-2xl p-5 text-white shadow-lg shadow-[#17686F]/20 relative overflow-hidden">
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300 mb-1">Closing Balance</p>
            <div className="flex items-baseline gap-1.5">
              <span className="text-xs font-bold text-emerald-300">{closingDrCr}</span>
              <span className="text-2xl font-black text-white tracking-tight">
                {fmt(initialData.closingBalance)}
              </span>
            </div>
            <p className="text-[10px] text-white/70 mt-1">As of {endDate ? format(endDate, "dd/MM/yyyy") : "close"}</p>
          </div>
        </div>
      )}

      {/* Main Ledger Table */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        {/* Table Header Bar */}
        <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-black tracking-tight text-[#1D3534]">
              {initialData ? `${initialData.accountCode} — ${initialData.accountName}` : "Select Account"}
            </h2>
            <p className="text-xs font-medium text-slate-500 mt-0.5">
              {startDate && endDate
                ? `Showing transactions from ${format(startDate, "dd/MM/yyyy")} to ${format(endDate, "dd/MM/yyyy")} (${activeFy})`
                : "All posted transactions"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-black">
              <CheckCircle2 className="h-3.5 w-3.5" /> Reconciled & In Equilibrium
            </span>
          </div>
        </div>

        {/* Prior Transactions Notice Banner */}
        {initialData && (initialData.priorCount || 0) > 0 && activeFy !== "ALL" && (
          <div className="mx-6 my-4 p-4 rounded-2xl bg-amber-50/90 border border-amber-200/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-amber-200/80 flex items-center justify-center flex-shrink-0 text-amber-800">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="text-xs text-amber-900 leading-relaxed">
                <span className="font-black uppercase tracking-wide">Historical Transactions Recorded:</span>{" "}
                <span>
                  <strong>{initialData.priorCount}</strong> prior transactions before {startDate ? format(startDate, "dd/MM/yyyy") : ""} are aggregated in the Opening Balance ({fmt(initialData.openingBalance)} {openingDrCr}).
                </span>
              </div>
            </div>
            <button
              onClick={() => handleSelectFy("ALL")}
              className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs transition-all shadow-sm shrink-0 uppercase tracking-wider"
            >
              Show All Time Transactions ({((initialData.priorCount || 0) + initialData.lines.length)})
            </button>
          </div>
        )}

        {/* Ledger Column Headers */}
        <div className="grid grid-cols-[110px_150px_1fr_150px_120px_120px_130px] gap-3 px-6 py-3.5 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500">
          <div>Date</div>
          <div>Voucher / Ref #</div>
          <div>Narration / Description</div>
          <div>Source Type</div>
          <div className="text-right">Debit (AED)</div>
          <div className="text-right">Credit (AED)</div>
          <div className="text-right">Balance (AED)</div>
        </div>

        {/* Opening Balance Row */}
        {initialData && (
          <div className="grid grid-cols-[110px_150px_1fr_150px_120px_120px_130px] gap-3 px-6 py-3 bg-slate-50/70 border-b border-slate-200 text-xs font-bold items-center">
            <div className="text-slate-400">{startDate ? format(startDate, "dd/MM/yyyy") : "—"}</div>
            <div className="text-slate-600 font-mono text-[11px]">OPENING</div>
            <div className="text-slate-500 italic">Balance Brought Forward (B/F)</div>
            <div>—</div>
            <div className="text-right text-slate-300">—</div>
            <div className="text-right text-slate-300">—</div>
            <div className={cn("text-right font-mono font-black text-sm", initialData.openingBalance < 0 ? "text-rose-600" : "text-slate-800")}>
              {fmt(initialData.openingBalance)} {openingDrCr}
            </div>
          </div>
        )}

        {/* Transaction Rows */}
        <div className="divide-y divide-slate-100">
          {!initialData || initialData.lines.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <BookOpen className="h-10 w-10 mx-auto mb-3 opacity-30 text-[#17686F]" />
              <p className="text-sm font-bold">No transactions found for the selected period.</p>
              <p className="text-xs text-slate-400 mt-1">Try expanding the financial year or selecting another date range.</p>
            </div>
          ) : (
            initialData.lines.map((line) => {
              const lineDrCr = line.balance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")

              return (
                <div
                  key={line.id}
                  className="grid grid-cols-[110px_150px_1fr_150px_120px_120px_130px] gap-3 px-6 py-3.5 hover:bg-slate-50/80 transition-colors text-xs items-center group"
                >
                  {/* Date */}
                  <div className="text-slate-600 font-medium tabular-nums">
                    {format(new Date(line.date), "dd/MM/yyyy")}
                  </div>

                  {/* Voucher / Ref # */}
                  <div className="font-mono text-[#17686F] font-bold text-[12px] truncate" title={line.reference ?? "—"}>
                    {line.reference ?? "—"}
                  </div>

                  {/* Narration */}
                  <div className="text-slate-700 font-medium truncate" title={line.narration}>
                    {line.narration || "—"}
                  </div>

                  {/* Source Badge */}
                  <div>
                    {line.source === "receipt" ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black uppercase">
                        Receipt Voucher
                      </span>
                    ) : line.source === "payment" ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-black uppercase">
                        Payment Voucher
                      </span>
                    ) : line.source === "invoice" ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-black uppercase">
                        Tax Invoice
                      </span>
                    ) : line.source === "bill" ? (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-black uppercase">
                        Vendor Bill
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 text-[10px] font-bold">
                        Manual Journal
                      </span>
                    )}
                  </div>

                  {/* Debit */}
                  <div className="text-right font-mono font-bold text-slate-700 tabular-nums">
                    {line.debit > 0 ? (
                      <span className="text-emerald-600">{fmt(line.debit)}</span>
                    ) : (
                      <span className="text-slate-200">—</span>
                    )}
                  </div>

                  {/* Credit */}
                  <div className="text-right font-mono font-bold text-slate-700 tabular-nums">
                    {line.credit > 0 ? (
                      <span className="text-rose-600">{fmt(line.credit)}</span>
                    ) : (
                      <span className="text-slate-200">—</span>
                    )}
                  </div>

                  {/* Balance */}
                  <div className={cn("text-right font-mono font-bold tabular-nums", line.balance < 0 ? "text-rose-600" : "text-slate-800")}>
                    {fmt(line.balance)} <span className="text-[10px] text-slate-400">{lineDrCr}</span>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Closing Balance Row */}
        {initialData && (
          <div className="grid grid-cols-[110px_150px_1fr_150px_120px_120px_130px] gap-3 px-6 py-4 bg-[#17686F] text-white font-black text-xs items-center">
            <div>{endDate ? format(endDate, "dd/MM/yyyy") : "—"}</div>
            <div>CLOSING</div>
            <div>Closing Balance Carried Forward (C/F)</div>
            <div>—</div>
            <div className="text-right font-mono">{fmt(initialData.totalDebit)}</div>
            <div className="text-right font-mono">{fmt(initialData.totalCredit)}</div>
            <div className="text-right font-mono text-sm text-emerald-200">
              {fmt(initialData.closingBalance)} {closingDrCr}
            </div>
          </div>
        )}
      </div>

      {/* Official Audit & Reconciliation Signatures Card */}
      <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-200/20">
        <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] mb-4">
          Account Reconciliation Sign-Off & Verification
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
            <p className="text-[11px] font-black uppercase text-slate-700 mb-8">Prepared By: Accountant</p>
            <div className="border-t border-slate-300 pt-2 flex justify-between text-[11px] text-slate-500 font-medium">
              <span>Signature</span>
              <span>Date: ___/___/2026</span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
            <p className="text-[11px] font-black uppercase text-slate-700 mb-8">Verified By: Internal Auditor / Finance Mgr</p>
            <div className="border-t border-slate-300 pt-2 flex justify-between text-[11px] text-slate-500 font-medium">
              <span>Signature</span>
              <span>Date: ___/___/2026</span>
            </div>
          </div>

          <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50">
            <p className="text-[11px] font-black uppercase text-slate-700 mb-8">Approved By: Managing Director / Partner</p>
            <div className="border-t border-slate-300 pt-2 flex justify-between text-[11px] text-slate-500 font-medium">
              <span>Signature</span>
              <span>Date: ___/___/2026</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
