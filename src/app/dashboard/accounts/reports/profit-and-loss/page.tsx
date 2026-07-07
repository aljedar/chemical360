import { getProfitAndLoss } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { TrendingUp } from "lucide-react"
import { PrintButton } from "@/components/ui/print-button"
import Link from "next/link"

export const dynamic = "force-dynamic"

interface Props {
  searchParams: { start?: string; end?: string }
}

export default async function ProfitAndLossPage({ searchParams }: Props) {
  // Default: current calendar year
  const now = new Date()
  const defaultStart = `${now.getFullYear()}-01-01`
  const defaultEnd   = `${now.getFullYear()}-12-31`

  const startStr = searchParams.start || defaultStart
  const endStr   = searchParams.end   || defaultEnd

  const pnl = await getProfitAndLoss(startStr, endStr)

  const fmt = (n: number) =>
    n.toLocaleString(undefined, { minimumFractionDigits: 2 })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Financial Reports"
        title="Profit and Loss"
        description="Income Statement showing company revenues and expenses for a selected period."
        icon={TrendingUp}
      >
        <div className="flex items-center gap-3">
          <PrintButton />
        </div>
      </PageHeader>

      {/* Date range filter */}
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
        <span className="ml-auto text-[11px] font-bold text-slate-400">
          {new Date(startStr).toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" })}
          {" — "}
          {new Date(endStr).toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" })}
        </span>
      </form>

      {/* KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-6">
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Total Income</p>
          <p className="text-3xl font-black text-[#17686F] font-mono">{fmt(pnl.totalIncome)}</p>
        </div>
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Total Expenses</p>
          <p className="text-3xl font-black text-rose-500 font-mono">
            {fmt(pnl.totalCogs + pnl.totalOperatingExpenses)}
          </p>
        </div>
        <div className={`bg-white rounded-[2rem] p-6 border shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32 ${pnl.netProfit >= 0 ? "border-emerald-200" : "border-rose-200"}`}>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Net Profit</p>
          <p className={`text-3xl font-black font-mono ${pnl.netProfit >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
            {fmt(pnl.netProfit)}
          </p>
        </div>
      </div>

      {/* Statement */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Profit and Loss Statement</h2>
          <p className="text-slate-400 font-medium mt-1">
            {new Date(startStr).toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" })}
            {" to "}
            {new Date(endStr).toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
        </div>

        <div className="p-8 space-y-8">

          {/* INCOME */}
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">Operating Income</h3>
            <div className="space-y-1">
              {pnl.incomeAccounts.length === 0 && (
                <p className="text-sm text-slate-400 py-2">No income accounts with activity for this period.</p>
              )}
              {pnl.incomeAccounts.map(acc => (
                <div key={acc.id} className="flex justify-between py-2 text-sm">
                  <div className="font-bold text-[#2D3436]">{acc.name}</div>
                  <div className="font-mono text-slate-600">{fmt(acc.netBalance)}</div>
                </div>
              ))}
              <div className="flex justify-between py-3 border-t border-slate-100 font-black text-sm text-[#17686F] uppercase tracking-widest">
                <div>Total Income</div>
                <div className="font-mono">{fmt(pnl.totalIncome)}</div>
              </div>
            </div>
          </div>

          {/* COGS */}
          {pnl.cogs.length > 0 && (
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">Cost of Goods Sold</h3>
              <div className="space-y-1">
                {pnl.cogs.map(acc => (
                  <div key={acc.id} className="flex justify-between py-2 text-sm">
                    <div className="font-bold text-[#2D3436]">{acc.name}</div>
                    <div className="font-mono text-slate-600">{fmt(acc.netBalance)}</div>
                  </div>
                ))}
                <div className="flex justify-between py-3 border-t border-slate-100 font-black text-sm text-[#17686F] uppercase tracking-widest">
                  <div>Total Cost of Goods Sold</div>
                  <div className="font-mono">{fmt(pnl.totalCogs)}</div>
                </div>
              </div>
            </div>
          )}

          {/* GROSS PROFIT */}
          <div className="flex justify-between py-4 bg-slate-50 px-4 rounded-xl border border-slate-100 font-black text-base text-[#1D3534]">
            <div>Gross Profit</div>
            <div className="font-mono">{fmt(pnl.grossProfit)}</div>
          </div>

          {/* OPERATING EXPENSES */}
          {pnl.operatingExpenses.length > 0 && (
            <div>
              <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">Operating Expenses</h3>
              <div className="space-y-1">
                {pnl.operatingExpenses.map(acc => (
                  <div key={acc.id} className="flex justify-between py-2 text-sm">
                    <div className="font-bold text-[#2D3436]">{acc.name}</div>
                    <div className="font-mono text-slate-600">{fmt(acc.netBalance)}</div>
                  </div>
                ))}
                <div className="flex justify-between py-3 border-t border-slate-100 font-black text-sm text-[#17686F] uppercase tracking-widest">
                  <div>Total Operating Expenses</div>
                  <div className="font-mono">{fmt(pnl.totalOperatingExpenses)}</div>
                </div>
              </div>
            </div>
          )}

          {/* NET PROFIT */}
          <div className={`flex justify-between p-6 rounded-xl border font-black text-xl ${pnl.netProfit >= 0 ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"}`}>
            <div className="uppercase tracking-widest text-sm self-center">Net Profit</div>
            <div className="font-mono">AED {fmt(pnl.netProfit)}</div>
          </div>

        </div>
      </div>
    </div>
  )
}
