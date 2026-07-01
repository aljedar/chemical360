import { getBalanceSheet } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Building2, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export default async function BalanceSheetPage() {
  const bs = await getBalanceSheet();

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial Reports"
        title="Balance Sheet"
        description="A snapshot of the company's financial position (Assets = Liabilities + Equity)."
        icon={Building2}
      >
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => window.print()} className="rounded-xl h-12 font-bold uppercase tracking-widest text-[11px] px-8 border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center gap-3">
            <Printer className="h-4 w-4" /> Print Report
          </Button>
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Balance Sheet</h2>
          <p className="text-slate-400 font-medium mt-1">As of {new Date().toLocaleDateString()}</p>
        </div>

        <div className="p-8 grid grid-cols-2 gap-12">
          
          {/* ASSETS (LEFT COLUMN) */}
          <div className="space-y-8">
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#1D3534] border-b-2 border-[#1D3534] pb-2 mb-4">Assets</h3>
              <div className="space-y-2">
                {bs.assets.map(acc => (
                  <div key={acc.id} className="flex justify-between py-1 text-sm border-b border-slate-50">
                    <div className="font-bold text-[#2D3436]">{acc.name}</div>
                    <div className="font-mono text-slate-600">{acc.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="flex justify-between p-4 bg-[#17686F] text-white rounded-xl font-black text-lg">
              <div className="uppercase tracking-widest text-[11px] self-center">Total Assets</div>
              <div className="font-mono">{bs.totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            </div>
          </div>

          {/* LIABILITIES & EQUITY (RIGHT COLUMN) */}
          <div className="space-y-8">
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#1D3534] border-b-2 border-[#1D3534] pb-2 mb-4">Liabilities</h3>
              <div className="space-y-2">
                {bs.liabilities.map(acc => (
                  <div key={acc.id} className="flex justify-between py-1 text-sm border-b border-slate-50">
                    <div className="font-bold text-[#2D3436]">{acc.name}</div>
                    <div className="font-mono text-slate-600">{acc.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  </div>
                ))}
                <div className="flex justify-between py-3 border-t border-slate-100 font-black text-[11px] text-slate-500 uppercase tracking-widest mt-2">
                  <div>Total Liabilities</div>
                  <div className="font-mono text-sm">{bs.totalLiabilities.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#1D3534] border-b-2 border-[#1D3534] pb-2 mb-4">Equity</h3>
              <div className="space-y-2">
                {bs.equities.map(acc => (
                  <div key={acc.id} className="flex justify-between py-1 text-sm border-b border-slate-50">
                    <div className="font-bold text-[#2D3436]">{acc.name}</div>
                    <div className="font-mono text-slate-600">{acc.netBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                  </div>
                ))}
                
                {/* Current Year Earnings */}
                <div className="flex justify-between py-1 text-sm border-b border-slate-50">
                  <div className="font-bold text-[#2D3436]">Current Year Earnings (Net Profit)</div>
                  <div className="font-mono text-slate-600">{bs.netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>

                <div className="flex justify-between py-3 border-t border-slate-100 font-black text-[11px] text-slate-500 uppercase tracking-widest mt-2">
                  <div>Total Equity</div>
                  <div className="font-mono text-sm">{bs.totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                </div>
              </div>
            </div>

            <div className="flex justify-between p-4 bg-[#17686F] text-white rounded-xl font-black text-lg">
              <div className="uppercase tracking-widest text-[11px] self-center">Total Liabilities & Equity</div>
              <div className="font-mono">{(bs.totalLiabilities + bs.totalEquity).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
            </div>

          </div>

        </div>
      </div>
    </div>
  )
}
