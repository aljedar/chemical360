"use client"

import * as React from "react"
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns"
import { Calculator, Download, Calendar, ArrowLeft, ExternalLink, ChevronDown, ChevronUp, Info, Mail } from "lucide-react"
import { generateVATReturn, sendVatReturnReminderAction, VATReturnData, VATLine } from "@/app/actions/tax"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { toast } from "sonner"
import { PreviewLink } from "@/components/shared/preview-link"
import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportVatReturnExcel, ExportOptions } from "@/lib/utils/excel-export"

/* ─── VAT Transaction detail table ─────────────────────────────────── */
function VATSectionRow({ 
  title, 
  lines, 
  amount, 
  vat, 
  type 
}: { 
  title: string; 
  lines: VATLine[]; 
  amount: number; 
  vat: number; 
  type: "output" | "input" 
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <React.Fragment>
      <tr>
        <td className="p-4">
          <span className="font-medium text-slate-700">{title}</span>
          {lines.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-2 mt-1">No transactions in this period.</p>
          ) : (
            <div className="mt-3">
              <button
                onClick={() => setOpen(o => !o)}
                className="flex items-center gap-2 text-[11px] font-black text-slate-500 hover:text-[#17686F] transition-colors"
              >
                {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {open ? "Hide" : "Show"} {lines.length} transaction{lines.length !== 1 ? "s" : ""}
              </button>
            </div>
          )}
        </td>
        <td className="p-4 text-right font-mono font-bold text-slate-900 align-top">
          {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </td>
        <td className="p-4 text-right font-mono font-bold text-slate-900 align-top">
          {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </td>
      </tr>

      {open && lines.length > 0 && (
        <tr>
          <td colSpan={3} className="p-4 pt-0">
            <div className="rounded-xl border border-slate-100 overflow-hidden text-[12px]">
              <div className="grid grid-cols-[100px_1fr_1fr_auto_110px_110px] bg-slate-50 px-4 py-2 border-b border-slate-100 gap-3">
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Date</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Reference</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Description</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Source</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400 text-right">Base Amount</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400 text-right">
                  {type === "output" ? "Output VAT" : "Input VAT"}
                </span>
              </div>

              {lines.map((l, i) => (
                <div
                  key={l.journalEntryId + i}
                  className="grid grid-cols-[100px_1fr_1fr_auto_110px_110px] items-center px-4 py-2.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/60 gap-3"
                >
                  <span className="text-slate-500 font-medium">
                    {new Date(l.date).toLocaleDateString("en-GB")}
                  </span>

                  <PreviewLink
                    href={`/dashboard/accounts/journals`}
                    className="font-mono text-[#17686F] font-bold hover:underline flex items-center gap-1"
                    title="View journal entry"
                  >
                    {l.reference ?? "—"}
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </PreviewLink>

                  <span className="text-slate-500 truncate">{l.description ?? "—"}</span>

                  <div className="flex items-center gap-1.5">
                    {l.invoiceId && (
                      <PreviewLink
                        href={`/dashboard/invoices/${l.invoiceId}`}
                        className="px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-black hover:bg-sky-100 transition-colors flex items-center gap-1"
                      >
                        {l.invoiceNumber ?? "Invoice"}
                        <ExternalLink className="h-3 w-3" />
                      </PreviewLink>
                    )}
                    {l.billId && (
                      <PreviewLink
                        href={`/dashboard/accounts/vendor-bills`}
                        className="px-2 py-0.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-black hover:bg-violet-100 transition-colors flex items-center gap-1"
                      >
                        {l.billNumber ?? "Bill"}
                        <ExternalLink className="h-3 w-3" />
                      </PreviewLink>
                    )}
                    {!l.invoiceId && !l.billId && (
                      <span className="text-[10px] text-slate-400 italic">{l.sourceType ?? "Manual"}</span>
                    )}
                  </div>

                  <span className={`text-right font-mono font-bold text-slate-700`}>
                    {l.baseAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                  <span className={`text-right font-mono font-bold ${type === "output" ? "text-rose-600" : "text-violet-600"}`}>
                    {l.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}

              <div className="grid grid-cols-[100px_1fr_1fr_auto_110px_110px] px-4 py-2.5 bg-slate-50 border-t border-slate-200 gap-3">
                <span className="col-span-4 font-black text-[10px] uppercase tracking-widest text-slate-500 self-center">
                  Period Total
                </span>
                <span className={`text-right font-mono font-black text-slate-800`}>
                  {lines.reduce((s, l) => s + l.baseAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className={`text-right font-mono font-black text-lg ${type === "output" ? "text-rose-600" : "text-violet-600"}`}>
                  {lines.reduce((s, l) => s + l.vatAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  )
}

/* ─── Main page ─────────────────────────────────────────────────────── */
export default function VATReturnPage() {
  const [data, setData] = React.useState<VATReturnData | null>(null)
  const [loading, setLoading] = React.useState(false)
  const [sendingEmail, setSendingEmail] = React.useState(false)

  // Default to JSF's active filing quarter: Jun 01 - Aug 31
  const defaultStart = "2026-06-01"
  const defaultEnd = "2026-08-31"

  const [startDateStr, setStartDateStr] = React.useState<string>(defaultStart)
  const [endDateStr, setEndDateStr] = React.useState<string>(defaultEnd)
  const [selectedYear, setSelectedYear] = React.useState<number>(2026)

  const fetchReport = async (sStr = startDateStr, eStr = endDateStr) => {
    setLoading(true)
    try {
      const result = await generateVATReturn(sStr, eStr)
      setData(result)
    } catch {
      toast.error("Failed to generate VAT report")
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => { 
    fetchReport(defaultStart, defaultEnd) 
  }, [])

  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 })

  const applyPreset = (s: string, e: string) => {
    setStartDateStr(s)
    setEndDateStr(e)
    fetchReport(s, e)
  }

  const handleSendReminderEmail = async () => {
    if (!startDateStr || !endDateStr) return
    setSendingEmail(true)
    try {
      const res = await sendVatReturnReminderAction(startDateStr, endDateStr, "info@rockanyplus.com")
      if (res.success) {
        toast.success(`VAT filing reminder sent to ${res.recipient} (${res.daysLeft} days to deadline)`)
      } else {
        toast.error("Failed to dispatch reminder email")
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to send reminder email")
    } finally {
      setSendingEmail(false)
    }
  }

  // Predefined presets calculation
  const currentMonthStart = format(startOfMonth(new Date()), "yyyy-MM-dd")
  const currentMonthEnd = format(endOfMonth(new Date()), "yyyy-MM-dd")
  const prevMonthStart = format(startOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd")
  const prevMonthEnd = format(endOfMonth(subMonths(new Date(), 1)), "yyyy-MM-dd")

  // Jedar Steel Factory (JSF) UAE FTA Cycle 3 Quarterly Tax Periods:
  // Q1: Dec 01 (prev year) – Feb 28/29
  // Q2: Mar 01 – May 31
  // Q3: Jun 01 – Aug 31 (Active filing period!)
  // Q4: Sep 01 – Nov 30
  const febDays = new Date(selectedYear, 2, 0).getDate() // 28 or 29
  const q1Start = `${selectedYear - 1}-12-01`
  const q1End = `${selectedYear}-02-${String(febDays).padStart(2, "0")}`
  const q2Start = `${selectedYear}-03-01`
  const q2End = `${selectedYear}-05-31`
  const q3Start = `${selectedYear}-06-01`
  const q3End = `${selectedYear}-08-31`
  const q4Start = `${selectedYear}-09-01`
  const q4End = `${selectedYear}-11-30`
  const fullYearStart = `${selectedYear}-01-01`
  const fullYearEnd = `${selectedYear}-12-31`

  // Detect active preset
  const isCurrentMonth = startDateStr === currentMonthStart && endDateStr === currentMonthEnd
  const isPrevMonth = startDateStr === prevMonthStart && endDateStr === prevMonthEnd
  const isQ1 = startDateStr === q1Start && endDateStr === q1End
  const isQ2 = startDateStr === q2Start && endDateStr === q2End
  const isQ3 = startDateStr === q3Start && endDateStr === q3End
  const isQ4 = startDateStr === q4Start && endDateStr === q4End
  const isFullYear = startDateStr === fullYearStart && endDateStr === fullYearEnd
  const isCustom = !isCurrentMonth && !isPrevMonth && !isQ1 && !isQ2 && !isQ3 && !isQ4 && !isFullYear

  const handleExcelExport = async (options: ExportOptions) => {
    if (!data) return
    await exportVatReturnExcel(
      {
        sales: {
          amount: data.sales.amount,
          vat: data.sales.vat,
          lines: data.sales.lines || []
        },
        purchases: {
          amount: data.purchases.amount,
          vat: data.purchases.vat,
          lines: data.purchases.lines || []
        },
        expenses: {
          amount: data.expenses.amount,
          vat: data.expenses.vat,
          lines: data.expenses.lines || []
        },
        netVatDue: data.netVatDue,
        outputVat: data.sales.vat,
        inputVat: data.purchases.vat + data.expenses.vat
      },
      {
        ...options,
        startDate: new Date(startDateStr),
        endDate: new Date(endDateStr)
      }
    )
  }

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <a href="/dashboard/accounts">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </a>
        <PageHeader
          tagline="Taxation & Compliance"
          title="VAT Return Report"
          description="Aggregated Input and Output VAT with transaction-level splitup for FTA submission."
          icon={Calculator}
        />
        <div className="ml-auto flex items-center gap-2">
          <Button
            onClick={handleSendReminderEmail}
            disabled={sendingEmail || !data}
            variant="outline"
            className="h-10 border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs"
            title="Send formal VAT filing reminder and summary to info@rockanyplus.com"
          >
            <Mail className="mr-1.5 h-4 w-4 text-[#17686F]" />
            {sendingEmail ? "Sending..." : "Send Reminder (info@rockanyplus.com)"}
          </Button>

          {data && (
            <ExportReportModal
              title="VAT Return Report"
              totalRecords={(data.sales.lines?.length || 0) + (data.purchases.lines?.length || 0) + (data.expenses.lines?.length || 0) + 4}
              pageSize={50}
              startDate={new Date(startDateStr)}
              endDate={new Date(endDateStr)}
              onExport={handleExcelExport}
            />
          )}
          <Button
            onClick={() => {
              const url = new URL('/dashboard/accounts/reports/vat-return/pdf', window.location.origin)
              if (startDateStr) url.searchParams.set('startDate', startDateStr)
              if (endDateStr) url.searchParams.set('endDate', endDateStr)
              window.open(url.toString(), '_blank')
            }}
            className="h-10 bg-[#17686F] hover:bg-[#1D3534] text-white font-bold text-xs shadow-md shadow-[#17686F]/20"
          >
            <Download className="mr-1.5 h-4 w-4" /> Export PDF
          </Button>
        </div>
      </div>

      {/* Date picker with Quick Presets */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 space-y-4 bg-slate-50">
          
          {/* Top Row: Year Switcher & Relative Presets */}
          <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-slate-200/60">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1">Tax Year:</span>
              {[2024, 2025, 2026].map((yr) => (
                <button
                  key={yr}
                  onClick={() => {
                    setSelectedYear(yr)
                    applyPreset(`${yr}-01-01`, `${yr}-12-31`)
                  }}
                  className={`px-3 py-1.5 rounded-lg font-black text-[11px] transition-all ${
                    selectedYear === yr && isFullYear
                      ? "bg-[#17686F] text-white shadow-md shadow-[#17686F]/20"
                      : selectedYear === yr
                      ? "bg-slate-200 text-slate-900"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {yr}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => applyPreset(currentMonthStart, currentMonthEnd)}
                className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all ${
                  isCurrentMonth
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                Current Month ({format(new Date(), "MMM yyyy")})
              </button>

              <button
                onClick={() => applyPreset(prevMonthStart, prevMonthEnd)}
                className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all ${
                  isPrevMonth
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                Previous Month ({format(subMonths(new Date(), 1), "MMM yyyy")})
              </button>
            </div>
          </div>

          {/* Second Row: FTA Cycle 3 Quarters for selected year */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-2">
              {selectedYear} FTA Quarters:
            </span>

            <button
              onClick={() => applyPreset(q1Start, q1End)}
              className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all ${
                isQ1
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Q1 (Dec – Feb {selectedYear})
            </button>

            <button
              onClick={() => applyPreset(q2Start, q2End)}
              className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all ${
                isQ2
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Q2 (Mar – May {selectedYear})
            </button>

            <button
              onClick={() => applyPreset(q3Start, q3End)}
              className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all flex items-center gap-1.5 ${
                isQ3
                  ? "bg-[#17686F] text-white shadow-sm ring-2 ring-[#17686F]/30"
                  : "bg-white text-slate-700 border border-emerald-500/50 hover:bg-slate-100"
              }`}
            >
              <span>Q3 (Jun – Aug {selectedYear})</span>
              <span className={`text-[8px] px-1.5 py-0.5 rounded font-black uppercase ${isQ3 ? "bg-amber-400 text-slate-900" : "bg-emerald-100 text-emerald-800"}`}>
                Current Filing
              </span>
            </button>

            <button
              onClick={() => applyPreset(q4Start, q4End)}
              className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all ${
                isQ4
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Q4 (Sep – Nov {selectedYear})
            </button>

            <button
              onClick={() => applyPreset(fullYearStart, fullYearEnd)}
              className={`px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all ${
                isFullYear
                  ? "bg-[#17686F] text-white shadow-sm"
                  : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-100"
              }`}
            >
              Full Year {selectedYear}
            </button>

            {isCustom && (
              <span className="px-3 py-1.5 bg-amber-50 text-amber-800 border border-amber-200 rounded-lg font-black text-[10px] uppercase tracking-wider">
                ● Custom Date Range
              </span>
            )}
          </div>

          {/* Third Row: Manual Date Inputs */}
          <div className="flex items-center gap-6 pt-2 border-t border-slate-200/60 flex-wrap">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period Start</p>
              <input
                type="date"
                value={startDateStr}
                onChange={e => setStartDateStr(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period End</p>
              <input
                type="date"
                value={endDateStr}
                onChange={e => setEndDateStr(e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <Button
              onClick={() => fetchReport(startDateStr, endDateStr)}
              disabled={loading}
              className="mt-5 h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold uppercase tracking-widest px-6"
            >
              {loading ? "Calculating..." : "Generate Return"}
            </Button>
          </div>
        </div>

        {data && (
          <div className="p-10 max-w-5xl mx-auto">

            {/* Header */}
            <div className="border-b-2 border-slate-900 pb-8 mb-8 flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tighter mb-2">VAT Return Form 201</h1>
                <p className="text-sm font-medium text-slate-500">Federal Tax Authority (FTA) Format</p>
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 mb-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-bold text-slate-700">
                    {new Date(data.periodStart).toLocaleDateString("en-GB")} – {new Date(data.periodEnd).toLocaleDateString("en-GB")}
                  </span>
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Generated: {new Date().toLocaleDateString("en-GB")} {new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>

            {/* Box 1 — Output VAT */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">1</div>
                Output VAT (Sales &amp; Other Outputs)
              </h3>
              {/* Full-width bordered box wrapping the entire section */}
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
                <div className="rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">Amount (AED)</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">VAT (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <VATSectionRow 
                        title="1a. Standard rated supplies in UAE (5%)"
                        lines={data.sales.lines}
                        amount={data.sales.amount}
                        vat={data.sales.vat}
                        type="output"
                      />
                      <tr className="bg-slate-50">
                        <td className="p-4 font-black text-slate-900 text-right">Total Output VAT</td>
                        <td className="p-4"></td>
                        <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{fmt(data.sales.vat)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Box 2 — Input VAT */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">2</div>
                Input VAT (Purchases &amp; Other Inputs)
              </h3>
              {/* Full-width bordered box wrapping the entire section */}
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
                <div className="rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">Amount (AED)</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">VAT (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <VATSectionRow 
                        title="2a. Standard rated purchases in UAE (5%)"
                        lines={data.purchases.lines.filter(l => l.vatAmount > 0)}
                        amount={data.purchases.standardAmount}
                        vat={data.purchases.standardVat}
                        type="input"
                      />
                      <VATSectionRow 
                        title="2b. Zero-rated &amp; Exempt ocean freight, shipping &amp; customs (0%)"
                        lines={data.purchases.lines.filter(l => l.vatAmount === 0)}
                        amount={data.purchases.zeroRatedAmount}
                        vat={0}
                        type="input"
                      />
                      <tr className="bg-slate-50 font-black text-slate-900">
                        <td className="p-4 text-right">Total Purchases &amp; Input VAT</td>
                        <td className="p-4 text-right font-mono font-bold text-slate-700">{fmt(data.purchases.amount)}</td>
                        <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{fmt(data.purchases.vat)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-start gap-2.5 text-xs text-slate-600">
                  <Info className="h-4 w-4 text-[#17686F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-800">FTA Compliance Note:</span> Line 2a reflects standard 5% taxable machinery, inventory, and materials where 5% VAT exactly applies. Line 2b reflects zero-rated / exempt international ocean freight, shipping lines, and import customs clearing (0% VAT pursuant to UAE VAT Executive Regulations Articles 45 &amp; 46).
                  </div>
                </div>
              </div>
            </div>

            {/* Box 3 — Input VAT Expenses */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">3</div>
                Input Expense VAT (Operating Expenses)
              </h3>
              {/* Full-width bordered box wrapping the entire section */}
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
                <div className="rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">Amount (AED)</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">VAT (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <VATSectionRow 
                        title="3a. Standard rated expenses in UAE (5%)"
                        lines={data.expenses.lines.filter(l => l.vatAmount > 0)}
                        amount={data.expenses.standardAmount}
                        vat={data.expenses.standardVat}
                        type="input"
                      />
                      <VATSectionRow 
                        title="3b. Zero-rated &amp; Exempt government fees, permits &amp; utilities (0%)"
                        lines={data.expenses.lines.filter(l => l.vatAmount === 0)}
                        amount={data.expenses.zeroRatedAmount}
                        vat={0}
                        type="input"
                      />
                      <tr className="bg-slate-50 font-black text-slate-900">
                        <td className="p-4 text-right">Total Expenses &amp; Input VAT</td>
                        <td className="p-4 text-right font-mono font-bold text-slate-700">{fmt(data.expenses.amount)}</td>
                        <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{fmt(data.expenses.vat)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="mt-3 p-3 bg-slate-50/80 border border-slate-200/80 rounded-xl flex items-start gap-2.5 text-xs text-slate-600">
                  <Info className="h-4 w-4 text-[#17686F] shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-slate-800">FTA Compliance Note:</span> Line 3a reflects standard 5% taxable operating expenses (bank charges, merchant fees) where 5% VAT exactly applies. Line 3b reflects non-taxable / exempt government authority fees (factory electrical load deposit, civil defense approvals, chamber of commerce, trade license renewals) where 0% VAT applies.
                  </div>
                </div>
              </div>
            </div>

            {/* Box 4 — Net VAT */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">4</div>
                Net VAT Due
              </h3>
              <div className={`border-2 rounded-2xl p-6 flex items-center justify-between ${
                data.netVatDue > 0 ? "bg-red-50/50 border-red-100" : "bg-emerald-50/50 border-emerald-100"
              }`}>
                <div>
                  <p className="font-bold text-slate-900 mb-1">
                    {data.netVatDue > 0 ? "Net VAT Payable to FTA" : "Net VAT Refundable from FTA"}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Output VAT {fmt(data.sales.vat)} − Input VAT {fmt(data.purchases.vat + data.expenses.vat)}
                  </p>
                </div>
                <div className={`text-4xl font-black font-mono tracking-tighter ${
                  data.netVatDue > 0 ? "text-red-600" : "text-emerald-600"
                }`}>
                  {fmt(Math.abs(data.netVatDue))} <span className="text-lg text-slate-400 font-bold ml-1">AED</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
