import { getTrialBalance } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Scale, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"

export default async function TrialBalancePage() {
  const balances = await getTrialBalance();
  
  const totalDebit = balances.reduce((sum, b) => sum + b.totalDebit, 0);
  const totalCredit = balances.reduce((sum, b) => sum + b.totalCredit, 0);

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial Reports"
        title="Trial Balance"
        description="A summary of all ledger balances to ensure debits equal credits."
        icon={Scale}
      >
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => window.print()} className="rounded-xl h-12 font-bold uppercase tracking-widest text-[11px] px-8 border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center gap-3">
            <Printer className="h-4 w-4" /> Print Report
          </Button>
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Trial Balance</h2>
          <p className="text-slate-400 font-medium mt-1">As of {new Date().toLocaleDateString()}</p>
        </div>

        <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-100">
          <div className="col-span-2 px-4">Account #</div>
          <div className="col-span-6">Account Name</div>
          <div className="col-span-2 text-right">Debit</div>
          <div className="col-span-2 text-right px-4">Credit</div>
        </div>

        <div className="divide-y divide-slate-100/50">
          {balances.map(acc => {
            const isDebitBalance = ["ASSET", "EXPENSE"].includes(acc.type);
            const displayDebit = isDebitBalance ? acc.netBalance : 0;
            const displayCredit = !isDebitBalance ? acc.netBalance : 0;

            return (
              <div key={acc.id} className="grid grid-cols-12 gap-4 p-4 hover:bg-slate-50/50 transition-colors group">
                <div className="col-span-2 px-4 font-mono text-slate-400 font-bold group-hover:text-[#17686F] transition-colors">{acc.accountNumber}</div>
                <div className="col-span-6 font-bold text-[#2D3436] flex items-center gap-2">
                  {acc.name}
                  <span className="text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-md bg-slate-100 text-slate-400">{acc.type}</span>
                </div>
                <div className="col-span-2 text-right font-mono text-[13px] font-bold text-slate-600">
                  {displayDebit > 0 ? displayDebit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                </div>
                <div className="col-span-2 text-right px-4 font-mono text-[13px] font-bold text-slate-600">
                  {displayCredit > 0 ? displayCredit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                </div>
              </div>
            )
          })}
        </div>

        <div className="grid grid-cols-12 gap-4 p-6 bg-[#17686F] text-white">
          <div className="col-span-8 px-4 font-black uppercase tracking-widest text-[11px] text-white/80">
            Total
          </div>
          <div className="col-span-2 text-right font-mono text-base font-black">
            {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <div className="col-span-2 text-right px-4 font-mono text-base font-black">
            {totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>
    </div>
  )
}
