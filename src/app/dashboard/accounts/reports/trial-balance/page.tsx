import { getTrialBalance } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Scale } from "lucide-react"
import { PrintButton } from "@/components/ui/print-button"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function TrialBalancePage() {
  const allBalances = await getTrialBalance()

  // Show only child accounts (parentId != null) with non-zero balances
  const childBalances = allBalances.filter(
    b => b.parentId !== null && (Math.abs(b.totalDebit) > 0 || Math.abs(b.totalCredit) > 0)
  )

  // Build a map of parentId → parent name/number for group headers
  // Parents are in allBalances too (or we can look them up from the IDs)
  const parentMap = new Map<string, { name: string; accountNumber: string }>()
  for (const b of allBalances) {
    if (b.parentId === null) {
      parentMap.set(b.id, { name: b.name, accountNumber: b.accountNumber })
    }
  }

  // Group children by parentId
  const grouped = new Map<string, typeof childBalances>()
  const ungrouped: typeof childBalances = []
  for (const b of childBalances) {
    if (b.parentId && parentMap.has(b.parentId)) {
      const arr = grouped.get(b.parentId) ?? []
      arr.push(b)
      grouped.set(b.parentId, arr)
    } else {
      ungrouped.push(b)
    }
  }

  const totalDebit  = childBalances.reduce((s, b) => s + (["ASSET","EXPENSE"].includes(b.type) ? b.netBalance : 0), 0)
  const totalCredit = childBalances.reduce((s, b) => s + (!["ASSET","EXPENSE"].includes(b.type) ? b.netBalance : 0), 0)

  const fmtNum = (n: number) => n.toLocaleString("en-GB", { minimumFractionDigits: 2 })

  // Render groups in account-number order
  const sortedGroups = Array.from(grouped.entries()).sort(([aId], [bId]) => {
    const aNum = parentMap.get(aId)?.accountNumber ?? ""
    const bNum = parentMap.get(bId)?.accountNumber ?? ""
    return aNum.localeCompare(bNum)
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Financial Reports"
        title="Trial Balance"
        description="A summary of all child ledger balances grouped under their parent accounts."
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
          {/* Grouped children */}
          {sortedGroups.map(([parentId, children]) => {
            const parent = parentMap.get(parentId)!
            return (
              <div key={parentId}>
                {/* Parent header row — bold, non-clickable */}
                <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200 items-center">
                  <div className="col-span-2 px-4 font-mono text-slate-400 text-[11px]">{parent.accountNumber}</div>
                  <div className="col-span-10 font-black text-[#1D3534] text-xs uppercase tracking-widest">
                    {parent.name}
                  </div>
                </div>

                {/* Child rows */}
                {children
                  .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
                  .map(acc => {
                    const isDebitBalance = ["ASSET", "EXPENSE"].includes(acc.type)
                    const displayDebit  = isDebitBalance ? acc.netBalance : 0
                    const displayCredit = !isDebitBalance ? acc.netBalance : 0

                    return (
                      <Link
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
                        <div className="col-span-2 text-right px-4 font-mono text-[13px] font-bold text-slate-600 tabular-nums">
                          {displayCredit > 0 ? fmtNum(displayCredit) : <span className="text-slate-200">—</span>}
                        </div>
                      </Link>
                    )
                  })}
              </div>
            )
          })}

          {/* Ungrouped (child accounts whose parent isn't in the trial balance) */}
          {ungrouped.length > 0 && (
            <div>
              <div className="grid grid-cols-12 gap-4 px-4 py-3 bg-slate-50 border-b border-slate-200">
                <div className="col-span-12 px-4 font-black text-xs uppercase tracking-widest text-slate-400">
                  Other Accounts
                </div>
              </div>
              {ungrouped
                .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
                .map(acc => {
                  const isDebitBalance = ["ASSET", "EXPENSE"].includes(acc.type)
                  const displayDebit  = isDebitBalance ? acc.netBalance : 0
                  const displayCredit = !isDebitBalance ? acc.netBalance : 0

                  return (
                    <Link
                      key={acc.id}
                      href={`/dashboard/accounts/reports/ledger/${acc.accountNumber}`}
                      className="grid grid-cols-12 gap-4 p-4 hover:bg-[#17686F]/5 transition-colors group border-b border-slate-50 last:border-0"
                    >
                      <div className="col-span-2 px-4 font-mono text-slate-500 font-bold text-[12px] group-hover:text-[#17686F] transition-colors">
                        {acc.accountNumber}
                      </div>
                      <div className="col-span-5 font-medium text-[#2D3436] text-sm group-hover:text-[#17686F] transition-colors">
                        {acc.name}
                      </div>
                      <div className="col-span-2">
                        <span className="text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-md bg-slate-100 text-slate-400 font-bold">
                          {acc.type}
                        </span>
                      </div>
                      <div className="col-span-1 text-right font-mono text-[13px] font-bold text-slate-600 tabular-nums">
                        {displayDebit > 0 ? fmtNum(displayDebit) : <span className="text-slate-200">—</span>}
                      </div>
                      <div className="col-span-2 text-right px-4 font-mono text-[13px] font-bold text-slate-600 tabular-nums">
                        {displayCredit > 0 ? fmtNum(displayCredit) : <span className="text-slate-200">—</span>}
                      </div>
                    </Link>
                  )
                })}
            </div>
          )}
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
