import { getTrialBalance } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Scale } from "lucide-react"
import { PrintButton } from "@/components/ui/print-button"
import { PreviewLink } from "@/components/shared/preview-link"

export const dynamic = "force-dynamic"

export default async function TrialBalancePage() {
  const allBalances = await getTrialBalance()

  // Use all balances that have non-zero net balance
  const activeBalances = allBalances.filter(
    b => Math.abs(b.netBalance) > 0.01
  )

  // Group by parent or type
  const grouped = new Map<string, { groupName: string, accounts: typeof activeBalances }>()
  
  for (const b of activeBalances) {
    let groupKey = b.type
    let groupName = b.type
    
    if (b.parentId) {
      const parent = allBalances.find(p => p.id === b.parentId)
      if (parent) {
        groupKey = parent.id
        groupName = `${parent.accountNumber} - ${parent.name}`
      }
    }
    
    const group = grouped.get(groupKey) ?? { groupName, accounts: [] }
    group.accounts.push(b)
    grouped.set(groupKey, group)
  }

  // Calculate display debits and credits for totals
  let totalDebit = 0;
  let totalCredit = 0;
  
  for (const b of activeBalances) {
    if (["ASSET", "EXPENSE"].includes(b.type)) {
      if (b.netBalance > 0) totalDebit += b.netBalance;
      else totalCredit += Math.abs(b.netBalance);
    } else {
      if (b.netBalance > 0) totalCredit += b.netBalance;
      else totalDebit += Math.abs(b.netBalance);
    }
  }

  const fmtNum = (n: number) => n.toLocaleString("en-GB", { minimumFractionDigits: 2 })

  // Render groups sorted by groupName
  const sortedGroups = Array.from(grouped.entries()).sort((a, b) => a[1].groupName.localeCompare(b[1].groupName))

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Financial Reports"
        title="Trial Balance"
        description="A summary of all ledger balances grouped by category."
        icon={Scale}
      >
        <div className="flex items-center gap-3">
          <PrintButton />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Trial Balance</h2>
          <p className="text-slate-400 font-medium mt-1">As of {new Date().toLocaleDateString("en-GB")}</p>
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-100">
          <div className="col-span-2 px-4">Account #</div>
          <div className="col-span-5">Account Name</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-1 text-right">Debit</div>
          <div className="col-span-2 text-right px-4">Credit</div>
        </div>

        <div>
          {sortedGroups.map(([groupId, group]) => {
            return (
              <div key={groupId}>
                {/* Parent header row — bold, non-clickable */}
                <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200 items-center">
                  <div className="col-span-12 px-4 font-black text-[#1D3534] text-xs uppercase tracking-widest">
                    {group.groupName}
                  </div>
                </div>

                {/* Child rows */}
                {group.accounts
                  .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
                  .map(acc => {
                    let displayDebit = 0;
                    let displayCredit = 0;
                    
                    if (["ASSET", "EXPENSE"].includes(acc.type)) {
                      if (acc.netBalance > 0) displayDebit = acc.netBalance;
                      else displayCredit = Math.abs(acc.netBalance);
                    } else {
                      if (acc.netBalance > 0) displayCredit = acc.netBalance;
                      else displayDebit = Math.abs(acc.netBalance);
                    }

                    return (
                      <PreviewLink
                        key={acc.id}
                        href={`/dashboard/accounts/reports/ledger/${acc.accountNumber}`}
                        className="grid grid-cols-12 gap-4 p-4 hover:bg-[#17686F]/5 transition-colors group border-b border-slate-50 last:border-0 cursor-pointer"
                      >
                        <div className="col-span-2 px-4 pl-8 font-mono text-slate-500 font-bold text-[12px] group-hover:text-[#17686F] transition-colors">
                          {acc.accountNumber}
                        </div>
                        <div className="col-span-5 font-medium text-[#2D3436] text-sm group-hover:text-[#17686F] transition-colors flex items-center gap-1">
                          {acc.name}
                          <span className="opacity-0 group-hover:opacity-60 text-[#17686F] transition-opacity text-[10px] ml-1">↗ drill down</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 font-bold">
                            {acc.type}
                          </span>
                        </div>
                        <div className="col-span-1 text-right font-mono text-[13px] font-bold text-slate-600 tabular-nums">
                          {displayDebit > 0 ? fmtNum(displayDebit) : <span className="text-slate-200">—</span>}
                        </div>
                        <div className="col-span-2 text-right px-4 font-mono text-slate-900">
                          {displayCredit > 0 ? fmtNum(displayCredit) : "—"}
                        </div>
                      </PreviewLink>
                    )
                  })}
              </div>
            )
          })}


        </div>

        {/* Totals row */}
        <div className="grid grid-cols-12 gap-4 p-6 bg-[#17686F] text-white">
          <div className="col-span-9 px-4 font-black uppercase tracking-widest text-[11px] text-white/80 self-center">
            Total
          </div>
          <div className="col-span-1 text-right font-mono text-base font-black tabular-nums">
            {fmtNum(totalDebit)}
          </div>
          <div className="col-span-2 text-right px-4 font-mono text-base font-black tabular-nums">
            {fmtNum(totalCredit)}
          </div>
        </div>
      </div>
    </div>
  )
}
