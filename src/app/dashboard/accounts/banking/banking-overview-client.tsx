"use client"

import * as React from "react"
import { Landmark, ArrowRight, Wallet, Activity, Filter, CheckCircle2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

export function BankingOverviewClient({ accounts }: { accounts: any[] }) {
  const [filter, setFilter] = React.useState<"NEEDS_ACTION" | "ALL">("NEEDS_ACTION")

  const pendingAccountsCount = accounts.filter(a => a.unreconciledCount > 0).length

  const filteredAccounts = accounts.filter(acc => {
    if (filter === "NEEDS_ACTION") {
      return acc.unreconciledCount > 0
    }
    return true
  })

  return (
    <div className="space-y-6">
      {/* FILTER CONTROLS */}
      <div className="flex items-center justify-between bg-slate-50/80 p-2 rounded-2xl border border-slate-100">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={() => setFilter("NEEDS_ACTION")}
            className={`h-10 px-5 rounded-xl font-black text-[11px] uppercase tracking-wider transition-all ${
              filter === "NEEDS_ACTION"
                ? "bg-[#17686F] text-white shadow-md shadow-[#17686F]/20"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            Needs Reconciliation Only
            {pendingAccountsCount > 0 && (
              <Badge className="ml-2 bg-amber-400 text-slate-950 font-black text-[10px] px-2 py-0.5 rounded-full border-none">
                {pendingAccountsCount}
              </Badge>
            )}
          </Button>

          <Button
            type="button"
            variant="ghost"
            onClick={() => setFilter("ALL")}
            className={`h-10 px-5 rounded-xl font-black text-[11px] uppercase tracking-wider transition-all ${
              filter === "ALL"
                ? "bg-slate-900 text-white shadow-md"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            All Accounts ({accounts.length})
          </Button>
        </div>

        <div className="text-xs font-bold text-slate-400 mr-2">
          {filter === "NEEDS_ACTION" && pendingAccountsCount === 0
            ? "All bank accounts are fully reconciled!"
            : `Showing ${filteredAccounts.length} account${filteredAccounts.length === 1 ? "" : "s"}`}
        </div>
      </div>

      {/* BANKING CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredAccounts.map((acc) => (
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

        {filteredAccounts.length === 0 && (
          <div className="col-span-full bg-emerald-50/50 border border-emerald-100 rounded-[2rem] p-12 flex flex-col items-center justify-center text-center">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mb-4" />
            <h3 className="text-lg font-black text-emerald-900">All Bank Accounts Up To Date!</h3>
            <p className="text-emerald-700 font-medium max-w-md mt-2">
              There are no pending items requiring reconciliation across your bank accounts right now.
            </p>
            <Button onClick={() => setFilter("ALL")} variant="outline" className="mt-6 rounded-xl font-bold border-emerald-200 text-emerald-800 hover:bg-emerald-100">
              View All Bank Accounts ({accounts.length})
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
