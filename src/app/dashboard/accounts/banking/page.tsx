import { getBankAccounts } from "@/app/actions/banking"
import { PageHeader } from "@/components/layout/page-header"
import { Landmark, ArrowRight, Wallet, Activity } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function BankingPage() {
  const accounts = await getBankAccounts();

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Banking"
        title="Bank Accounts & Reconciliation"
        description="Manage your bank accounts, view live balances, and reconcile statements."
        icon={Landmark}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {accounts.map((acc) => (
          <div key={acc.id} className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden group hover:border-[#17686F]/30 transition-all duration-300 flex flex-col">
            <div className="p-6 border-b border-slate-50 flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 border border-slate-100 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform duration-300">
                  <Wallet className="h-5 w-5 text-slate-500 group-hover:text-[#17686F] transition-colors" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 tracking-tight text-lg group-hover:text-[#17686F] transition-colors">{acc.name}</h3>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono mt-0.5">{acc.accountNumber}</p>
                </div>
              </div>
            </div>
            
            <div className="p-6 bg-slate-50/50 flex-1 flex flex-col justify-center">
              <div className="text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1">Live Ledger Balance</div>
              <div className="text-3xl font-black text-slate-900 font-mono tracking-tight">
                {acc.balance >= 0 ? '' : '-'}<span className="text-slate-400 mr-1">AED</span>{Math.abs(acc.balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <Activity className={`h-4 w-4 ${acc.unreconciledCount > 0 ? 'text-amber-500' : 'text-emerald-500'}`} />
                {acc.unreconciledCount > 0 ? (
                  <span className="text-amber-600 font-bold">{acc.unreconciledCount} items to reconcile</span>
                ) : (
                  <span className="text-emerald-600 font-bold">Up to date</span>
                )}
              </div>
              <Link href={`/dashboard/accounts/banking/${acc.id}`}>
                <Button size="sm" className="rounded-xl font-bold bg-slate-900 text-white hover:bg-[#17686F] transition-colors h-9 px-4 text-[11px] uppercase tracking-wider">
                  Reconcile
                  <ArrowRight className="h-3 w-3 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        ))}

        {accounts.length === 0 && (
          <div className="col-span-full bg-slate-50 border-2 border-dashed border-slate-200 rounded-[2rem] p-12 flex flex-col items-center justify-center text-center">
            <Landmark className="h-12 w-12 text-slate-300 mb-4" />
            <h3 className="text-lg font-black text-slate-700">No Bank Accounts Found</h3>
            <p className="text-slate-500 font-medium max-w-md mt-2">
              You haven't set up any bank or cash accounts in your Chart of Accounts. Create an Asset account with the subtype "BANK" to see it here.
            </p>
            <Link href="/dashboard/accounts/coa">
              <Button className="mt-6 rounded-xl font-bold bg-[#17686F] text-white hover:bg-[#125358]">
                Go to Chart of Accounts
              </Button>
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
