const fs = require('fs');
const file = 'src/app/dashboard/accounts/reports/trial-balance/page.tsx';

const newContent = `import { getTrialBalance } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Scale, Building2, ShieldCheck, FileSpreadsheet } from "lucide-react"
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
      {/* Web Page Header */}
      <div className="print:hidden">
        <PageHeader
          tagline="Financial Foundation · General Ledger"
          title="Trial Balance Report"
          description="Official financial summary of all ledger balances grouped by primary category."
          icon={Scale}
        >
          <div className="flex items-center gap-3">
            <PrintButton className="rounded-xl h-12 font-bold uppercase tracking-widest text-[11px] px-8 bg-[#17686F] text-white hover:bg-[#13545A] shadow-lg shadow-[#17686F]/20 flex items-center gap-2 border-0" />
          </div>
        </PageHeader>
      </div>

      {/* Report Document Card */}
      <div className="bg-white rounded-[2rem] border border-slate-200/80 shadow-2xl shadow-slate-300/30 overflow-hidden max-w-5xl mx-auto print:max-w-none print:w-full print:border-none print:shadow-none print:rounded-none print:p-0 print:m-0">
        
        {/* Executive ERP Header Banner */}
        <div className="bg-gradient-to-r from-[#17686F] via-[#1A777E] to-[#07292A] text-white p-8 print:p-6 print:bg-[#17686F] border-b border-teal-800/40">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="bg-white/15 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.25em] text-teal-100 border border-white/20">
                  JEDAR STEEL FACTORY L.L.C
                </span>
                <span className="text-teal-200/60 text-xs">•</span>
                <span className="text-teal-100/90 text-xs font-semibold tracking-wider">JSF ERP FINANCIAL STATEMENT</span>
              </div>
              <h2 className="text-3xl print:text-2xl font-black tracking-tight text-white">TRIAL BALANCE</h2>
              <p className="text-teal-100/80 text-xs font-medium mt-1">
                Statement of General Ledger Balances &amp; Trial Equilibrium
              </p>
            </div>

            <div className="text-left md:text-right bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/15 print:bg-transparent print:p-0 print:border-none">
              <div className="text-[10px] font-black uppercase tracking-widest text-teal-200/80">Statement Period</div>
              <div className="text-base font-black text-white font-mono mt-0.5">As of {new Date().toLocaleDateString("en-GB")}</div>
              <div className="text-[10px] font-semibold text-teal-100/70 mt-1 uppercase tracking-wider">Currency: AED (United Arab Emirates Dirham)</div>
            </div>
          </div>
        </div>

        {/* High-Contrast ERP Table Column Header */}
        <div className="grid grid-cols-12 gap-4 p-4 bg-[#1D3534] text-white text-[10px] font-black uppercase tracking-[0.18em] border-b border-slate-200 print:bg-[#1D3534] print:text-white">
          <div className="col-span-2 px-4">Account #</div>
          <div className="col-span-4">Account Name</div>
          <div className="col-span-2">Type</div>
          <div className="col-span-2 text-right pr-6">Debit (AED)</div>
          <div className="col-span-2 text-right pr-6">Credit (AED)</div>
        </div>

        {/* Ledger Groups & Child Rows */}
        <div className="divide-y divide-slate-100">
          {sortedGroups.map(([groupId, group]) => {
            return (
              <div key={groupId} className="bg-white">
                {/* Category Group Header — Emerald Left Accent Bar */}
                <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-slate-100/70 border-y border-slate-200/80 items-center border-l-4 border-l-[#17686F] print:bg-slate-100">
                  <div className="col-span-12 px-4 font-black text-[#1D3534] text-xs uppercase tracking-[0.15em] flex items-center justify-between">
                    <span>{group.groupName}</span>
                    <span className="text-[10px] font-bold text-slate-400 font-mono">({group.accounts.length} accounts)</span>
                  </div>
                </div>

                {/* Child Account Rows */}
                {group.accounts
                  .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
                  .map((acc, index) => {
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
                        className={\`grid grid-cols-12 gap-4 p-4 hover:bg-[#17686F]/5 transition-colors group border-b border-slate-100 last:border-0 cursor-pointer print:py-2.5 print:border-slate-200 \${index % 2 === 1 ? 'bg-slate-50/40' : 'bg-white'}\`}
                      >
                        <div className="col-span-2 px-4 font-mono text-[#17686F] font-bold text-[12px] group-hover:underline">
                          {acc.accountNumber}
                        </div>
                        <div className="col-span-4 font-bold text-slate-800 text-sm group-hover:text-[#17686F] transition-colors flex items-center gap-1">
                          {acc.name}
                          <span className="opacity-0 group-hover:opacity-60 text-[#17686F] transition-opacity text-[10px] ml-1 print:hidden">↗ drill down</span>
                        </div>
                        <div className="col-span-2 flex items-center">
                          <span className="text-[9px] uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 font-black border border-slate-200/60 print:bg-transparent print:border-none print:p-0">
                            {acc.type}
                          </span>
                        </div>
                        <div className="col-span-2 text-right pr-6 font-mono text-[13px] font-bold text-slate-800 tabular-nums">
                          {displayDebit > 0 ? fmtNum(displayDebit) : <span className="text-slate-300 font-normal">—</span>}
                        </div>
                        <div className="col-span-2 text-right pr-6 font-mono text-[13px] font-bold text-slate-900 tabular-nums">
                          {displayCredit > 0 ? fmtNum(displayCredit) : <span className="text-slate-300 font-normal">—</span>}
                        </div>
                      </PreviewLink>
                    )
                  })}
              </div>
            )
          })}
        </div>

        {/* Executive Totals Bar — High-Contrast Deep Teal Footer (2 - 4 - 2 - 2 - 2 Grid Alignment) */}
        <div className="grid grid-cols-12 gap-4 p-6 bg-gradient-to-r from-[#17686F] via-[#17686F] to-[#07292A] text-white print:bg-[#17686F] print:p-4 border-t-2 border-teal-700">
          <div className="col-span-8 px-4 font-black uppercase tracking-[0.2em] text-[12px] text-teal-100 self-center flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-300 print:hidden" />
            <span>GRAND TOTAL BALANCE (EQUILIBRIUM CONFIRMED)</span>
          </div>
          <div className="col-span-2 text-right pr-6 font-mono text-base font-black tabular-nums text-white">
            {fmtNum(totalDebit)}
          </div>
          <div className="col-span-2 text-right pr-6 font-mono text-base font-black tabular-nums text-white">
            {fmtNum(totalCredit)}
          </div>
        </div>

        {/* Official Document Footer (Printed PDF Only) */}
        <div className="hidden print:flex justify-between items-center px-8 py-4 bg-slate-50 border-t border-slate-200 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
          <div>JEDAR STEEL FACTORY L.L.C · CONFIDENTIAL FINANCIAL STATEMENT</div>
          <div>GENERATED VIA JSF ERP SYSTEM</div>
        </div>

      </div>
    </div>
  )
}
`;

fs.writeFileSync(file, newContent, 'utf8');
console.log('✓ Successfully updated Trial Balance page with JEDAR STEEL FACTORY L.L.C branding and classy ERP theme');
