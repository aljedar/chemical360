const fs = require('fs');
const file = 'src/app/dashboard/accounts/reports/trial-balance/page.tsx';

const newContent = `import { getTrialBalance } from "@/app/actions/reports"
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
        groupName = \`\${parent.accountNumber} - \${parent.name}\`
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
    <div className="space-y-6 py-4 px-10 print:p-0 print:m-0 print:space-y-0">
      <div className="print:hidden">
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
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto print:max-w-none print:w-full print:border-none print:shadow-none print:rounded-none print:p-0 print:m-0">
        <div className="p-8 text-center border-b border-slate-100 print:py-6">
          <div className="hidden print:block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-1">
            AL SHAHIN METAL INDUSTRIES · ARC SYSTEM
          </div>
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Trial Balance</h2>
          <p className="text-slate-400 font-medium text-xs mt-1">As of {new Date().toLocaleDateString("en-GB")}</p>
        </div>

        {/* Column headers — Balanced Grid Alignment (2 - 4 - 2 - 2 - 2) */}
        <div className="grid grid-cols-12 gap-4 p-4 bg-slate-50/80 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-200 print:bg-slate-100">
          <div className="col-span-2 px-4">Account #</div>
          <div className="col-span-4">Account Name</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-2 text-right pr-6">Debit (AED)</div>
          <div className="col-span-2 text-right pr-6">Credit (AED)</div>
        </div>

        <div>
          {sortedGroups.map(([groupId, group]) => {
            return (
              <div key={groupId}>
                {/* Parent header row — bold, non-clickable */}
                <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-slate-50/60 border-b border-slate-200 items-center print:bg-slate-100/50">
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
                        href={\`/dashboard/accounts/reports/ledger/\${acc.accountNumber}\`}
                        className="grid grid-cols-12 gap-4 p-4 hover:bg-[#17686F]/5 transition-colors group border-b border-slate-100 last:border-0 cursor-pointer print:py-2.5 print:border-slate-200"
                      >
                        <div className="col-span-2 px-4 pl-8 font-mono text-slate-600 font-bold text-[12px] group-hover:text-[#17686F] transition-colors">
                          {acc.accountNumber}
                        </div>
                        <div className="col-span-4 font-medium text-[#2D3436] text-sm group-hover:text-[#17686F] transition-colors flex items-center gap-1">
                          {acc.name}
                          <span className="opacity-0 group-hover:opacity-60 text-[#17686F] transition-opacity text-[10px] ml-1 print:hidden">↗ drill down</span>
                        </div>
                        <div className="col-span-2">
                          <span className="text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-md bg-slate-100 text-slate-500 font-bold print:bg-transparent print:p-0">
                            {acc.type}
                          </span>
                        </div>
                        <div className="col-span-2 text-right pr-6 font-mono text-[13px] font-bold text-slate-700 tabular-nums">
                          {displayDebit > 0 ? fmtNum(displayDebit) : <span className="text-slate-300">—</span>}
                        </div>
                        <div className="col-span-2 text-right pr-6 font-mono text-[13px] font-bold text-slate-900 tabular-nums">
                          {displayCredit > 0 ? fmtNum(displayCredit) : <span className="text-slate-300">—</span>}
                        </div>
                      </PreviewLink>
                    )
                  })}
              </div>
            )
          })}
        </div>

        {/* Totals row — Dedicated Spans for Debit and Credit (col-span-8 / col-span-2 / col-span-2) */}
        <div className="grid grid-cols-12 gap-4 p-6 bg-[#17686F] text-white print:bg-slate-900 print:p-4 print:text-white">
          <div className="col-span-8 px-4 font-black uppercase tracking-widest text-[11px] text-white/90 self-center">
            Total
          </div>
          <div className="col-span-2 text-right pr-6 font-mono text-base font-black tabular-nums">
            {fmtNum(totalDebit)}
          </div>
          <div className="col-span-2 text-right pr-6 font-mono text-base font-black tabular-nums">
            {fmtNum(totalCredit)}
          </div>
        </div>
      </div>
    </div>
  )
}
`;

fs.writeFileSync(file, newContent, 'utf8');
console.log('✓ Successfully updated Trial Balance page with aligned grid and print styles');
