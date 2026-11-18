import { getLedgerDrillDown } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { BookOpen, ArrowLeft, ExternalLink, Printer } from "lucide-react"
import Link from "next/link"
import { PrintButton } from "@/components/ui/print-button"

export const dynamic = "force-dynamic"

interface Props {
  params: { accountCode: string }
  searchParams: { from?: string; to?: string }
}

function fmt(n: number) {
  return Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2 })
}

function fmtDate(d: Date) {
  return new Date(d).toLocaleDateString("en-GB")
}

export default async function LedgerDrillDownPage({ params, searchParams }: Props) {
  const { accountCode } = params
  const { from, to } = searchParams

  const data = await getLedgerDrillDown(accountCode, from, to)

  if (!data) {
    return (
      <div className="p-10 text-center text-slate-400">
        <p className="text-lg font-bold">Account not found: <code>{accountCode}</code></p>
        <Link href="/dashboard/accounts/reports" className="text-[#17686F] hover:underline mt-4 block">
          ← Back to Reports
        </Link>
      </div>
    )
  }

  const backUrl = `/dashboard/accounts/reports/trial-balance`

  return (
    <div className="space-y-6 py-4 px-10">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={backUrl}>
          <button className="h-10 w-10 rounded-xl hover:bg-slate-100 flex items-center justify-center transition-colors">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </button>
        </Link>
        <PageHeader
          tagline="Ledger Detail"
          title={`${data.accountCode} — ${data.accountName}`}
          description={
            from && to
              ? `Transactions from ${new Date(from).toLocaleDateString("en-GB")} to ${new Date(to).toLocaleDateString("en-GB")}`
              : "All posted transactions for this account"
          }
          icon={BookOpen}
        >
          <div className="flex items-center gap-3 print:hidden">
            <a
              href={`/dashboard/accounts/reports/ledger/pdf?accountCode=${data.accountCode}${from ? `&startDate=${from}` : ""}${to ? `&endDate=${to}` : ""}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#17686F] hover:bg-[#0D3B3F] text-white font-bold text-xs uppercase tracking-wider transition-colors shadow-sm"
            >
              <Printer className="h-4 w-4" /> Download PDF
            </a>
            <Link
              href={`/dashboard/accounts/reports/ledger?accountCode=${data.accountCode}`}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider transition-colors"
            >
              Full Ledger View <ExternalLink className="h-3.5 w-3.5" />
            </Link>
            <PrintButton />
          </div>
        </PageHeader>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 gap-4 max-w-5xl mx-auto print:hidden">
        <div className="bg-white rounded-2xl border border-slate-100 shadow p-5 text-center">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Opening Balance</p>
          <p className={`text-2xl font-black font-mono ${data.openingBalance >= 0 ? "text-slate-700" : "text-rose-500"}`}>
            {data.openingBalance < 0 ? "-" : ""}{fmt(data.openingBalance)}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow p-5 text-center">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Period Movement</p>
          <p className="text-2xl font-black font-mono text-slate-700">
            {data.lines.length} transaction{data.lines.length !== 1 ? "s" : ""}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 shadow p-5 text-center">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Closing Balance</p>
          <p className={`text-2xl font-black font-mono ${data.closingBalance >= 0 ? "text-[#17686F]" : "text-rose-500"}`}>
            {data.closingBalance < 0 ? "-" : ""}{fmt(data.closingBalance)}
          </p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden max-w-7xl mx-auto">
        {/* Table header */}
        <div className="p-6 border-b border-slate-100 text-center">
          <h2 className="text-xl font-black tracking-tight text-[#1D3534]">
            {data.accountCode} — {data.accountName}
          </h2>
          {from && to && (
            <p className="text-sm text-slate-400 mt-1">
              {new Date(from).toLocaleDateString("en-GB")} to {new Date(to).toLocaleDateString("en-GB")}
            </p>
          )}
        </div>

        {/* Column headers */}
        <div className="grid grid-cols-[120px_140px_1fr_160px_120px_120px_130px] gap-3 px-6 py-3 bg-slate-50/80 border-b border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-500">
          <div>Date</div>
          <div>Journal #</div>
          <div>Narration</div>
          <div>Source</div>
          <div className="text-right">Debit</div>
          <div className="text-right">Credit</div>
          <div className="text-right">Balance</div>
        </div>

        {/* Opening balance row */}
        {from && (
          <div className="grid grid-cols-[120px_140px_1fr_160px_120px_120px_130px] gap-3 px-6 py-3 bg-slate-50/50 border-b border-slate-100 text-sm">
            <div className="text-slate-400 font-medium">{new Date(from).toLocaleDateString("en-GB")}</div>
            <div className="text-slate-400 font-mono">—</div>
            <div className="text-slate-500 font-medium italic">Opening Balance</div>
            <div></div>
            <div></div>
            <div></div>
            <div className={`text-right font-mono font-bold text-sm ${data.openingBalance >= 0 ? "text-slate-700" : "text-rose-500"}`}>
              {data.openingBalance < 0 ? "-" : ""}{fmt(data.openingBalance)}
            </div>
          </div>
        )}

        {/* Transaction rows */}
        <div className="divide-y divide-slate-50">
          {data.lines.length === 0 ? (
            <div className="p-10 text-center text-slate-400 font-medium">
              No transactions found for this period.
            </div>
          ) : (
            data.lines.map((line) => (
              <div
                key={line.id}
                className="grid grid-cols-[120px_140px_1fr_160px_120px_120px_130px] gap-3 px-6 py-3 hover:bg-slate-50/60 transition-colors text-sm items-center"
              >
                {/* Date */}
                <div className="text-slate-500 font-medium tabular-nums">{fmtDate(line.date)}</div>

                {/* Journal # */}
                <div className="font-mono text-[#17686F] font-bold text-[12px]">
                  {line.reference ?? "—"}
                </div>

                {/* Narration */}
                <div className="text-slate-600 font-medium truncate" title={line.narration}>
                  {line.narration}
                </div>

                {/* Source */}
                <div>
                  {line.source === "invoice" && line.sourceId ? (
                    <Link
                      href={`/dashboard/invoices/${line.sourceId}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-black hover:bg-sky-100 transition-colors"
                    >
                      INV → {line.sourceNumber ?? ""}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : line.source === "bill" && line.sourceId ? (
                    <Link
                      href={`/dashboard/accounts/vendor-bills`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-black hover:bg-violet-100 transition-colors"
                    >
                      BILL → {line.sourceNumber ?? ""}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic font-medium">Manual</span>
                  )}
                </div>

                {/* Debit */}
                <div className="text-right font-mono text-[13px] font-bold text-slate-600 tabular-nums">
                  {line.debit > 0 ? fmt(line.debit) : <span className="text-slate-200">—</span>}
                </div>

                {/* Credit */}
                <div className="text-right font-mono text-[13px] font-bold text-slate-600 tabular-nums">
                  {line.credit > 0 ? fmt(line.credit) : <span className="text-slate-200">—</span>}
                </div>

                {/* Running balance */}
                <div className={`text-right font-mono text-[13px] font-bold tabular-nums ${line.balance >= 0 ? "text-[#1D3534]" : "text-rose-500"}`}>
                  {line.balance < 0 ? "-" : ""}{fmt(line.balance)}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Closing balance row */}
        <div className="grid grid-cols-[120px_140px_1fr_160px_120px_120px_130px] gap-3 px-6 py-4 bg-[#17686F] text-white font-black">
          <div className="col-span-4 uppercase tracking-widest text-[11px] text-white/70 self-center">
            Closing Balance
          </div>
          <div className="col-span-2"></div>
          <div className={`text-right font-mono text-lg ${data.closingBalance >= 0 ? "text-white" : "text-rose-300"}`}>
            {data.closingBalance < 0 ? "-" : ""}{fmt(data.closingBalance)}
          </div>
        </div>
      </div>
    </div>
  )
}
