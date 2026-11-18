import { getAccountLedger } from "@/app/actions/accounting"
import { notFound } from "next/navigation"
import { BookOpen, ArrowLeft, ArrowDownRight, ArrowUpRight, Scale, Printer } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LedgerClient } from "./ledger-client"
import { RecordTransactionDialog } from "@/components/accounts/record-transaction-dialog"
import { prisma } from "@/lib/prisma"

export default async function AccountLedgerPage({ params }: { params: { id: string } }) {
  const account = await getAccountLedger(params.id)

  if (!account) {
    notFound()
  }

  const allAccounts = await prisma.ledgerAccount.findMany({
    where: { isActive: true },
    select: { id: true, name: true, accountNumber: true, type: true },
    orderBy: { accountNumber: 'asc' }
  });

  // Calculate totals
  const totalDebit = account.journalLines.reduce((sum, line) => sum + line.debit, 0)
  const totalCredit = account.journalLines.reduce((sum, line) => sum + line.credit, 0)
  
  // Calculate balance based on account type
  let balance = 0
  let balanceType = "DR"
  
  if (account.type === "ASSET" || account.type === "EXPENSE") {
    balance = totalDebit - totalCredit
    balanceType = balance >= 0 ? "DR" : "CR"
  } else {
    // LIABILITY, EQUITY, REVENUE
    balance = totalCredit - totalDebit
    balanceType = balance >= 0 ? "CR" : "DR"
  }

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline={`Account Code: ${account.accountNumber}`}
        title={account.name}
        description={`General Ledger details for ${account.type} account.`}
        icon={BookOpen}
      >
        <div className="flex items-center gap-3">
          <Link href="/dashboard/accounts/chart">
            <Button variant="outline" className="h-12 border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 hover:text-[#17686F] transition-all font-bold uppercase tracking-widest text-[11px] px-6 gap-2">
              <ArrowLeft className="h-4 w-4" /> Back to Chart
            </Button>
          </Link>
          <a
            href={`/dashboard/accounts/reports/ledger/pdf?accountCode=${account.accountNumber}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Button className="h-12 bg-[#17686F] hover:bg-[#0D3B3F] text-white rounded-xl shadow-lg shadow-[#17686F]/20 font-bold uppercase tracking-widest text-[11px] px-6 gap-2">
              <Printer className="h-4 w-4" /> Print / PDF
            </Button>
          </a>
          <Link href={`/dashboard/accounts/reports/ledger?accountCode=${account.accountNumber}`}>
            <Button variant="outline" className="h-12 border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 font-bold uppercase tracking-widest text-[11px] px-5 gap-2">
              Reconcile
            </Button>
          </Link>
          <RecordTransactionDialog 
            currentAccount={{
              id: account.id,
              name: account.name,
              accountNumber: account.accountNumber,
              type: account.type
            }} 
            allAccounts={allAccounts} 
          />
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-200/20 relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-emerald-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black tracking-widest text-[11px] uppercase text-slate-400">Total Debits</h3>
              <div className="h-8 w-8 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-600">
                <ArrowDownRight className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-black text-slate-400">AED</span>
              <span className="text-3xl font-black text-[#1D3534] tracking-tighter">{totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-xl shadow-slate-200/20 relative overflow-hidden group">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-rose-50 rounded-full group-hover:scale-150 transition-transform duration-500 ease-out" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black tracking-widest text-[11px] uppercase text-slate-400">Total Credits</h3>
              <div className="h-8 w-8 rounded-xl bg-rose-100 flex items-center justify-center text-rose-600">
                <ArrowUpRight className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-black text-slate-400">AED</span>
              <span className="text-3xl font-black text-[#1D3534] tracking-tighter">{totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-[#17686F] to-[#0D3B3F] rounded-3xl p-6 border border-slate-100 shadow-xl shadow-[#17686F]/20 relative overflow-hidden">
          <div className="absolute -right-4 -top-4 w-32 h-32 bg-white/5 rounded-full blur-xl" />
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-black tracking-widest text-[11px] uppercase text-white/70">Current Balance ({balanceType})</h3>
              <div className="h-8 w-8 rounded-xl bg-white/10 flex items-center justify-center text-emerald-400 backdrop-blur-md">
                <Scale className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-sm font-black text-emerald-400/70">AED</span>
              <span className="text-3xl font-black text-white tracking-tighter">{Math.abs(balance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden p-6">
        <div className="mb-6">
          <h2 className="text-xl font-black tracking-tight text-[#1D3534]">Transaction Details</h2>
          <p className="text-sm font-medium text-slate-500">A complete history of all entries hitting this account.</p>
        </div>
        <LedgerClient data={account.journalLines} />
      </div>
    </div>
  )
}
