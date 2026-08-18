"use client"

import * as React from "react"
import type { getProfitAndLoss } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { TrendingUp } from "lucide-react"
import { PrintButton } from "@/components/ui/print-button"
import Link from "next/link"
import { PreviewLink } from "@/components/shared/preview-link"

import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportProfitAndLossExcel, ExportOptions } from "@/lib/utils/excel-export"

import { ReportToolbar } from "@/components/reports/report-toolbar"

function fmtNum(n: number) {
  return n.toLocaleString("en-GB", { minimumFractionDigits: 2 })
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString("en-GB")
}

type PNLData = Awaited<ReturnType<typeof getProfitAndLoss>>
type AccItem = PNLData["incomeAccounts"][number]

/** Renders one account-group section (Income / COGS / Expenses) */
function AccountSection({
  title,
  accounts,
  total,
  totalLabel,
  showZero,
  startStr,
  endStr,
}: {
  title: string
  accounts: AccItem[]
  total: number
  totalLabel: string
  showZero: boolean
  startStr: string
  endStr: string
}) {
  const visible = showZero ? accounts : accounts.filter(a => Math.abs(a.netBalance) > 0.005)

  return (
    <div>
      <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">
        {title}
      </h3>
      <div className="space-y-1">
        {visible.length === 0 ? (
          <p className="text-sm text-slate-300 py-2 italic">No accounts with activity in this period.</p>
        ) : (
          visible.map(acc => (
            <PreviewLink
              key={acc.id}
              href={`/dashboard/accounts/reports/ledger/${acc.accountNumber}?from=${startStr}&to=${endStr}`}
              className="flex justify-between py-2 text-sm rounded-lg hover:bg-[#17686F]/5 px-2 group transition-colors"
            >
              <div className="font-medium text-[#2D3436] group-hover:text-[#17686F] transition-colors flex items-center gap-2">
                <span className="font-mono text-[11px] text-slate-400 font-normal">{acc.accountNumber}</span>
                {acc.name}
              </div>
              <div className="font-mono text-[#2D3436] font-bold tabular-nums">{fmtNum(acc.netBalance)}</div>
            </PreviewLink>
          ))
        )}

        <div className="flex justify-between py-2 border-t border-slate-200 font-black text-sm text-[#1D3534] mt-2">
          <span>{totalLabel}</span>
          <span className="font-mono tabular-nums">{fmtNum(total)}</span>
        </div>
      </div>
    </div>
  )
}

export function ProfitAndLossClient({
  pnl,
  startStr,
  endStr,
}: {
  pnl: PNLData
  startStr: string
  endStr: string
}) {
  const [showZero, setShowZero] = React.useState(false)

  const fmtStart = fmtDate(startStr)
  const fmtEnd   = fmtDate(endStr)

  const totalRecords =
    (pnl.incomeAccounts?.length || pnl.revenues?.length || 0) +
    (pnl.cogs?.length || 0) +
    (pnl.operatingExpenses?.length || 0)

  const handleExport = async (options: ExportOptions) => {
    await exportProfitAndLossExcel(pnl, {
      ...options,
      startDate: startStr,
      endDate: endStr
    })
  }

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Financial Reports"
        title="Profit and Loss"
        description="Income Statement showing company revenues and expenses. Click any account row to drill down into transactions."
        icon={TrendingUp}
      >
        <div className="flex items-center gap-3 print:hidden">
          <ReportToolbar
            reportType="date-range"
            pdfEndpoint="/dashboard/accounts/reports/profit-and-loss/pdf"
            defaultStartDate={startStr}
            defaultEndDate={endStr}
          />
          <ExportReportModal
            title="Profit & Loss Report"
            totalRecords={totalRecords}
            pageSize={50}
            startDate={startStr}
            endDate={endStr}
            onExport={handleExport}
          />
        </div>
      </PageHeader>

      {/* Date range filter + zero toggle */}
      <form method="GET" className="flex items-end gap-4 bg-white rounded-2xl border border-slate-100 shadow p-5 print:hidden">
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">From</label>
          <input
            name="start"
            type="date"
            defaultValue={startStr}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
          />
        </div>
        <div>
          <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">To</label>
          <input
            name="end"
            type="date"
            defaultValue={endStr}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
          />
        </div>
        <button
          type="submit"
          className="h-10 px-6 bg-[#17686F] hover:bg-[#125358] text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-colors"
        >
          Apply
        </button>
        <Link
          href="/dashboard/accounts/reports/profit-and-loss"
          className="h-10 px-5 border border-slate-200 rounded-xl text-[11px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50 transition-colors flex items-center"
        >
          Reset
        </Link>

        {/* Show zero accounts toggle */}
        <label className="ml-auto flex items-center gap-2 cursor-pointer select-none">
          <div
            role="switch"
            aria-checked={showZero}
            onClick={() => setShowZero(s => !s)}
            className={`relative w-9 h-5 rounded-full transition-colors cursor-pointer ${showZero ? "bg-[#17686F]" : "bg-slate-200"}`}
          >
            <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${showZero ? "translate-x-4" : "translate-x-0"}`} />
          </div>
          <span className="text-[11px] font-black uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-colors">
            Show zero accounts
          </span>
        </label>

        <span className="text-[11px] font-bold text-slate-400">
          {fmtStart}{" — "}{fmtEnd}
        </span>
      </form>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-6">
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Total Income</p>
          <p className="text-3xl font-black text-[#17686F] font-mono tabular-nums">{fmtNum(pnl.totalIncome)}</p>
        </div>
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Total Expenses</p>
          <p className="text-3xl font-black text-rose-500 font-mono tabular-nums">
            {fmtNum(pnl.totalCogs + pnl.totalOperatingExpenses)}
          </p>
        </div>
        <div className={`bg-white rounded-[2rem] p-6 border shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32 ${pnl.netProfit >= 0 ? "border-emerald-200" : "border-rose-200"}`}>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Net Profit</p>
          <p className={`text-3xl font-black font-mono tabular-nums ${pnl.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            {fmtNum(pnl.netProfit)}
          </p>
        </div>
      </div>

      {/* P&L Statement */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Profit and Loss Statement</h2>
          <p className="text-slate-400 font-medium mt-1">
            {fmtStart}{" to "}{fmtEnd}
          </p>
        </div>

        <div className="p-8 space-y-8">

          {/* INCOME */}
          <AccountSection
            title="Operating Income"
            accounts={pnl.incomeAccounts}
            total={pnl.totalIncome}
            totalLabel="Total Income"
            showZero={showZero}
            startStr={startStr}
            endStr={endStr}
          />

          {/* COGS */}
          <AccountSection
            title="Cost of Goods Sold"
            accounts={pnl.cogs}
            total={pnl.totalCogs}
            totalLabel="Total Cost of Goods Sold"
            showZero={showZero}
            startStr={startStr}
            endStr={endStr}
          />

          {/* GROSS PROFIT */}
          <div className="flex justify-between py-4 bg-slate-50 px-4 rounded-xl border border-slate-100 font-black text-base text-[#1D3534]">
            <div>Gross Profit</div>
            <div className="font-mono tabular-nums">{fmtNum(pnl.grossProfit)}</div>
          </div>

          {/* OPERATING EXPENSES */}
          <AccountSection
            title="Operating Expenses"
            accounts={pnl.operatingExpenses}
            total={pnl.totalOperatingExpenses}
            totalLabel="Total Operating Expenses"
            showZero={showZero}
            startStr={startStr}
            endStr={endStr}
          />

          {/* NET PROFIT */}
          <div className={`flex justify-between p-6 rounded-xl border font-black text-xl ${pnl.netProfit >= 0 ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
            <div className="uppercase tracking-widest text-sm self-center">Net Profit</div>
            <div className="font-mono tabular-nums">AED {fmtNum(pnl.netProfit)}</div>
          </div>

        </div>
      </div>
    </div>
  )
}
