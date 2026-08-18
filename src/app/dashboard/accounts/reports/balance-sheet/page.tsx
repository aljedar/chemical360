import { getBalanceSheet } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Building2 } from "lucide-react"
import { PrintButton } from "@/components/ui/print-button"
import Link from "next/link"
import { PreviewLink } from "@/components/shared/preview-link"
import type { AccountBalance } from "@/app/actions/reports"

import { BalanceSheetExportButton } from "./balance-sheet-export"

export const dynamic = "force-dynamic"

function fmtNum(n: number) {
  return n.toLocaleString("en-GB", { minimumFractionDigits: 2 })
}

/** Groups a flat list into { [parentId]: children[] } with a parallel parent-info lookup */
function groupAccounts(accounts: AccountBalance[]) {
  // Build parent-info map from the full list (parents have parentId === null)
  const parentInfo = new Map<string, { name: string; accountNumber: string }>()
  for (const a of accounts) {
    if (a.parentId === null) {
      parentInfo.set(a.id, { name: a.name, accountNumber: a.accountNumber })
    }
  }

  // Group children
  const grouped = new Map<string, AccountBalance[]>()
  const ungrouped: AccountBalance[] = []

  for (const a of accounts) {
    if (a.parentId === null) continue // skip parent rows — shown as headers
    if (a.parentId && parentInfo.has(a.parentId)) {
      const arr = grouped.get(a.parentId) ?? []
      arr.push(a)
      grouped.set(a.parentId, arr)
    } else {
      ungrouped.push(a)
    }
  }

  return { grouped, ungrouped, parentInfo }
}

/** Renders one column (Assets, Liabilities, or Equity) */
function AccountColumn({
  title,
  accounts,
  total,
  totalLabel,
  startDateStr,
  endDateStr,
}: {
  title: string
  accounts: AccountBalance[]
  total: number
  totalLabel: string
  startDateStr?: string
  endDateStr?: string
}) {
  const { grouped, ungrouped, parentInfo } = groupAccounts(accounts)

  // Sort groups by parent account number
  const sortedGroups = Array.from(grouped.entries()).sort(([aId], [bId]) => {
    const aNum = parentInfo.get(aId)?.accountNumber ?? ""
    const bNum = parentInfo.get(bId)?.accountNumber ?? ""
    return aNum.localeCompare(bNum)
  })

  return (
    <div className="space-y-2">
      {/* Section header */}
      <h3 className="text-sm font-black uppercase tracking-widest text-[#1D3534] border-b-2 border-[#1D3534] pb-2 mb-4">
        {title}
      </h3>

      {/* Grouped children */}
      {sortedGroups.map(([parentId, children]) => {
        const parent = parentInfo.get(parentId)!
        const subtotal = children.reduce((s, c) => s + c.netBalance, 0)

        return (
          <div key={parentId} className="mb-3">
            {/* Parent label */}
            <div className="flex justify-between py-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <span>{parent.accountNumber} — {parent.name}</span>
            </div>

            {/* Child rows — clickable */}
            {children
              .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
              .map(child => (
                <PreviewLink
                  key={child.id}
                  href={`/dashboard/accounts/reports/ledger/${child.accountNumber}?from=${startDateStr || ''}&to=${endDateStr || ''}`}
                  className="flex justify-between py-1 text-sm border-b border-slate-50 pl-4 hover:bg-[#17686F]/5 rounded-lg group transition-colors"
                >
                  <div className="font-medium text-[#2D3436] group-hover:text-[#17686F] transition-colors flex items-center gap-1">
                    <span className="font-mono text-[11px] text-slate-400 mr-1">{child.accountNumber}</span>
                    {child.name}
                    <span className="opacity-0 group-hover:opacity-50 text-[10px] text-[#17686F] transition-opacity ml-1">↗</span>
                  </div>
                  <div className="font-mono text-slate-600 font-bold tabular-nums">
                    {fmtNum(child.netBalance)}
                  </div>
                </PreviewLink>
              ))}

            {/* Parent subtotal */}
            <div className="flex justify-between py-1.5 mt-1 border-t border-slate-200 text-[12px] font-black text-[#1D3534]">
              <div>Subtotal: {parent.name}</div>
              <div className="font-mono tabular-nums">{fmtNum(subtotal)}</div>
            </div>
          </div>
        )
      })}

      {/* Ungrouped children */}
      {ungrouped.map(child => (
        <PreviewLink
          key={child.id}
          href={`/dashboard/accounts/reports/ledger/${child.accountNumber}?from=${startDateStr || ''}&to=${endDateStr || ''}`}
          className="flex justify-between py-1 text-sm border-b border-slate-50 hover:bg-[#17686F]/5 rounded-lg group transition-colors"
        >
          <div className="font-medium text-[#2D3436] group-hover:text-[#17686F] transition-colors flex items-center gap-1">
            <span className="font-mono text-[11px] text-slate-400 mr-1">{child.accountNumber}</span>
            {child.name}
          </div>
          <div className="font-mono text-slate-600 font-bold tabular-nums">
            {fmtNum(child.netBalance)}
          </div>
        </PreviewLink>
      ))}

      {/* Section total */}
      <div className="flex justify-between p-4 bg-[#17686F] text-white rounded-xl font-black text-lg mt-4">
        <div className="uppercase tracking-widest text-[11px] self-center">{totalLabel}</div>
        <div className="font-mono tabular-nums">{fmtNum(total)}</div>
      </div>
    </div>
  )
}

import { ReportToolbar } from "@/components/reports/report-toolbar"

export default async function BalanceSheetPage({
  searchParams,
}: {
  searchParams?: Promise<{ startDate?: string, endDate?: string }> | { startDate?: string, endDate?: string }
}) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {}
  const startDateStr = resolvedParams.startDate || "2025-01-01";
  const endDateStr = resolvedParams.endDate || "2025-12-31";
  const startDate = startDateStr ? new Date(startDateStr) : undefined;
  const endDate = endDateStr ? new Date(endDateStr) : undefined;
  const bs = await getBalanceSheet(startDate, endDate)

  const effectiveAsOf = endDate || startDate;
  const formattedAsOfDate = effectiveAsOf
    ? effectiveAsOf.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })
    : new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Financial Reports"
        title="Balance Sheet"
        description="A snapshot of the company's financial position (Assets = Liabilities + Equity). Click any account to drill down."
        icon={Building2}
      >
        <div className="flex items-center gap-3">
          <ReportToolbar
            reportType="date-range"
            pdfEndpoint="/dashboard/accounts/reports/balance-sheet/pdf"
            defaultStartDate="2025-01-01"
            defaultEndDate="2025-12-31"
          >
            <BalanceSheetExportButton bsData={bs} />
          </ReportToolbar>
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-5xl mx-auto">
        <div className="p-8 text-center border-b border-slate-100">
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Balance Sheet</h2>
          <p className="text-slate-400 font-medium mt-1">
            Period: {startDate ? startDate.toLocaleDateString("en-GB") : "Start"} to {endDate ? endDate.toLocaleDateString("en-GB") : "End"}
          </p>
        </div>

        <div className="p-8 grid grid-cols-2 gap-12">

          {/* LEFT — ASSETS */}
          <AccountColumn
            title="Assets"
            accounts={bs.assets}
            total={bs.totalAssets}
            totalLabel="Total Assets"
            startDateStr={startDateStr}
            endDateStr={endDateStr}
          />

          {/* RIGHT — LIABILITIES & EQUITY */}
          <div className="space-y-8">
            {/* Liabilities */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#1D3534] border-b-2 border-[#1D3534] pb-2 mb-4">
                Liabilities
              </h3>
              <div className="space-y-1">
                {(() => {
                  const { grouped, ungrouped, parentInfo } = groupAccounts(bs.liabilities)
                  const sortedGroups = Array.from(grouped.entries()).sort(([aId], [bId]) => {
                    return (parentInfo.get(aId)?.accountNumber ?? "").localeCompare(parentInfo.get(bId)?.accountNumber ?? "")
                  })
                  return (
                    <>
                      {sortedGroups.map(([parentId, children]) => {
                        const parent = parentInfo.get(parentId)!
                        const subtotal = children.reduce((s, c) => s + c.netBalance, 0)
                        return (
                          <div key={parentId} className="mb-3">
                            <div className="flex justify-between py-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
                              <span>{parent.accountNumber} — {parent.name}</span>
                            </div>
                            {children.sort((a,b) => a.accountNumber.localeCompare(b.accountNumber)).map(child => (
                              <PreviewLink key={child.id} href={`/dashboard/accounts/reports/ledger/${child.accountNumber}?from=${startDateStr || ''}&to=${endDateStr || ''}`}
                                className="flex justify-between py-1 text-sm border-b border-slate-50 pl-4 hover:bg-[#17686F]/5 rounded-lg group transition-colors">
                                <div className="font-medium text-[#2D3436] group-hover:text-[#17686F] transition-colors flex items-center gap-1">
                                  <span className="font-mono text-[11px] text-slate-400 mr-1">{child.accountNumber}</span>
                                  {child.name}
                                  <span className="opacity-0 group-hover:opacity-50 text-[10px] text-[#17686F] transition-opacity ml-1">↗</span>
                                </div>
                                <div className="font-mono text-slate-600 font-bold tabular-nums">{fmtNum(child.netBalance)}</div>
                              </PreviewLink>
                            ))}
                            <div className="flex justify-between py-1.5 mt-1 border-t border-slate-200 text-[12px] font-black text-[#1D3534]">
                              <div>Subtotal: {parent.name}</div>
                              <div className="font-mono tabular-nums">{fmtNum(subtotal)}</div>
                            </div>
                          </div>
                        )
                      })}
                      {ungrouped.map(child => (
                        <PreviewLink key={child.id} href={`/dashboard/accounts/reports/ledger/${child.accountNumber}?from=${startDateStr || ''}&to=${endDateStr || ''}`}
                          className="flex justify-between py-1 text-sm border-b border-slate-50 hover:bg-[#17686F]/5 rounded-lg group transition-colors">
                          <div className="font-medium text-[#2D3436] group-hover:text-[#17686F] flex items-center gap-1">
                            <span className="font-mono text-[11px] text-slate-400 mr-1">{child.accountNumber}</span>
                            {child.name}
                          </div>
                          <div className="font-mono text-slate-600 font-bold tabular-nums">{fmtNum(child.netBalance)}</div>
                        </PreviewLink>
                      ))}
                    </>
                  )
                })()}
                <div className="flex justify-between py-3 border-t border-slate-100 font-black text-[11px] text-slate-500 uppercase tracking-widest mt-2">
                  <div>Total Liabilities</div>
                  <div className="font-mono text-sm tabular-nums">{fmtNum(bs.totalLiabilities)}</div>
                </div>
              </div>
            </div>

            {/* Equity */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#1D3534] border-b-2 border-[#1D3534] pb-2 mb-4">
                Equity
              </h3>
              <div className="space-y-1">
                {bs.equities.map(acc => (
                  acc.parentId === null ? (
                    // Top-level equity — show as header
                    <div key={acc.id} className="flex justify-between py-1 text-sm border-b border-slate-50">
                      <div className="font-bold text-[#2D3436]">{acc.name}</div>
                      <div className="font-mono text-slate-600 tabular-nums">{fmtNum(acc.netBalance)}</div>
                    </div>
                  ) : (
                    <PreviewLink key={acc.id} href={`/dashboard/accounts/reports/ledger/${acc.accountNumber}?from=${startDateStr || ''}&to=${endDateStr || ''}`}
                      className="flex justify-between py-1 text-sm border-b border-slate-50 pl-4 hover:bg-[#17686F]/5 rounded-lg group transition-colors">
                      <div className="font-medium text-[#2D3436] group-hover:text-[#17686F] flex items-center gap-1">
                        <span className="font-mono text-[11px] text-slate-400 mr-1">{acc.accountNumber}</span>
                        {acc.name}
                      </div>
                      <div className="font-mono text-slate-600 font-bold tabular-nums">{fmtNum(acc.netBalance)}</div>
                    </PreviewLink>
                  )
                ))}

                {/* Current Year Earnings */}
                <div className="flex justify-between py-1 text-sm border-b border-slate-50">
                  <div className="font-bold text-[#2D3436]">Current Year Earnings (Net Profit)</div>
                  <div className="font-mono text-slate-600 tabular-nums">{fmtNum(bs.netProfit)}</div>
                </div>

                <div className="flex justify-between py-3 border-t border-slate-100 font-black text-[11px] text-slate-500 uppercase tracking-widest mt-2">
                  <div>Total Equity</div>
                  <div className="font-mono text-sm tabular-nums">{fmtNum(bs.totalEquity)}</div>
                </div>
              </div>
            </div>

            <div className="flex justify-between p-4 bg-[#17686F] text-white rounded-xl font-black text-lg">
              <div className="uppercase tracking-widest text-[11px] self-center">Total Liabilities &amp; Equity</div>
              <div className="font-mono tabular-nums">{fmtNum(bs.totalLiabilities + bs.totalEquity)}</div>
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}
