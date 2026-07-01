import { getProfitAndLoss } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { TrendingUp, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export default async function ProfitAndLossPage() {
  const pnl = await getProfitAndLoss();

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial Reports"
        title="Profit and Loss"
        description="Income Statement showing company revenues and expenses over a period."
        icon={TrendingUp}
      >
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => window.print()} className="rounded-xl h-12 font-bold uppercase tracking-widest text-[11px] px-8 border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center gap-3">
            <Printer className="h-4 w-4" /> Print Report
          </Button>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-6">
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Total Income</p>
          <p className="text-3xl font-black text-[#17686F] font-mono">
            {pnl.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="bg-white rounded-[2rem] p-6 border border-slate-100 shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Total Expenses</p>
          <p className="text-3xl font-black text-rose-500 font-mono">
            {(pnl.totalCogs + pnl.totalOperatingExpenses).toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className={`bg-white rounded-[2rem] p-6 border shadow-xl shadow-slate-200/20 text-center flex flex-col justify-center h-32 ${pnl.netProfit >= 0 ? 'border-emerald-200' : 'border-rose-200'}`}>
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-1">Net Profit</p>
          <p className={`text-3xl font-black font-mono ${pnl.netProfit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {pnl.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Profit and Loss Statement</h2>
          <p className="text-slate-400 font-medium mt-1">For the Year To Date</p>
        </div>

        <div className="p-8 space-y-8">
          
          {/* REVENUES */}
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">Operating Income</h3>
            <div className="space-y-1">
              {pnl.revenues.map(acc => (
                <div key={acc.id} className="flex justify-between py-2 text-sm">
                  <div className="font-bold text-[#2D3436]">{acc.name}</div>
                  <div className="font-mono text-slate-600">{acc.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              ))}
              <div className="flex justify-between py-3 border-t border-slate-100 font-black text-sm text-[#17686F] uppercase tracking-widest">
                <div>Total Income</div>
                <div className="font-mono">{pnl.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>

          {/* COGS */}
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">Cost of Goods Sold</h3>
            <div className="space-y-1">
              {pnl.cogs.map(acc => (
                <div key={acc.id} className="flex justify-between py-2 text-sm">
                  <div className="font-bold text-[#2D3436]">{acc.name}</div>
                  <div className="font-mono text-slate-600">{acc.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              ))}
              <div className="flex justify-between py-3 border-t border-slate-100 font-black text-sm text-[#17686F] uppercase tracking-widest">
                <div>Total Cost of Goods Sold</div>
                <div className="font-mono">{pnl.totalCogs.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>

          {/* GROSS PROFIT */}
          <div className="flex justify-between py-4 bg-slate-50 px-4 rounded-xl border border-slate-100 font-black text-base text-[#1D3534]">
            <div>Gross Profit</div>
            <div className="font-mono">{pnl.grossProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
          </div>

          {/* OPERATING EXPENSES */}
          <div>
            <h3 className="text-[11px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-200 pb-2 mb-3">Operating Expenses</h3>
            <div className="space-y-1">
              {pnl.operatingExpenses.map(acc => (
                <div key={acc.id} className="flex justify-between py-2 text-sm">
                  <div className="font-bold text-[#2D3436]">{acc.name}</div>
                  <div className="font-mono text-slate-600">{acc.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              ))}
              <div className="flex justify-between py-3 border-t border-slate-100 font-black text-sm text-[#17686F] uppercase tracking-widest">
                <div>Total Operating Expenses</div>
                <div className="font-mono">{pnl.totalOperatingExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
              </div>
            </div>
          </div>

          {/* NET PROFIT */}
          <div className={`flex justify-between p-6 rounded-xl border font-black text-xl ${pnl.netProfit >= 0 ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'}`}>
            <div className="uppercase tracking-widest text-sm self-center">Net Profit</div>
            <div className="font-mono">AED {pnl.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
          </div>

        </div>
      </div>
    </div>
  )
}
