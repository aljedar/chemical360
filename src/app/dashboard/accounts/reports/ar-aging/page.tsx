import { getArAgingReport } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { Clock } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

import { ArAgingExportButton } from "./ar-aging-export"
import { ReportToolbar } from "@/components/reports/report-toolbar"

export const dynamic = "force-dynamic"

const BUCKET_STYLE: Record<string, string> = {
  "Current (0-30)": "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Overdue 31-60":  "bg-amber-50 text-amber-700 border-amber-200",
  "Overdue 61-90":  "bg-orange-50 text-orange-700 border-orange-200",
  "Overdue 90+":    "bg-rose-50 text-rose-700 border-rose-200",
}

export default async function ARAgingReportPage({
  searchParams,
}: {
  searchParams?: Promise<{ startDate?: string, endDate?: string }> | { startDate?: string, endDate?: string }
}) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {}
  const startDateStr = resolvedParams.startDate;
  const endDateStr = resolvedParams.endDate;
  const startDate = startDateStr ? new Date(startDateStr) : undefined;
  const endDate = endDateStr ? new Date(endDateStr) : undefined;
  const { details, summary } = await getArAgingReport(startDate, endDate)

  const fmt = (n: number) =>
    "AED " + n.toLocaleString(undefined, { minimumFractionDigits: 2 })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Accounts Receivable"
        title="AR Aging Report"
        description="Outstanding customer balances grouped by days outstanding from due date."
        icon={Clock}
      >
        <div className="flex items-center gap-3">
          <ReportToolbar
            reportType="date-range"
            pdfEndpoint="/dashboard/accounts/reports/ar-aging/pdf"
          >
            <ArAgingExportButton details={details} summary={summary} />
          </ReportToolbar>
        </div>
      </PageHeader>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {(["Current (0-30)", "Overdue 31-60", "Overdue 61-90", "Overdue 90+"] as const).map(bucket => (
          <div key={bucket} className={`rounded-2xl border p-5 ${BUCKET_STYLE[bucket]}`}>
            <p className="text-[10px] font-black uppercase tracking-widest mb-2 opacity-70">{bucket}</p>
            <p className="text-2xl font-black font-mono">
              {(summary[bucket] || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
            <p className="text-[10px] font-bold opacity-50 mt-1">AED</p>
          </div>
        ))}
      </div>

      {/* Detail table */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
            {details.length} outstanding invoice{details.length !== 1 ? "s" : ""}
          </p>
          <p className="text-sm font-bold text-slate-700">
            Total Outstanding: <span className="text-rose-600 font-black font-mono ml-1">
              AED {(summary["Total"] || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </p>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-b border-slate-100">
              <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Client</TableHead>
              <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Invoice #</TableHead>
              <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Issued</TableHead>
              <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Due Date</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Invoice Amt</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Paid</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Outstanding</TableHead>
              <TableHead className="text-center font-black text-slate-500 uppercase tracking-widest text-[10px]">Days Out</TableHead>
              <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Bucket</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {details.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-10 text-slate-400 font-medium">
                  No outstanding balances found.
                </TableCell>
              </TableRow>
            ) : (
              details.map((row, i) => (
                <TableRow key={i} className="border-b border-slate-50 hover:bg-slate-50/50">
                  <TableCell className="font-bold text-slate-700">{row.clientName}</TableCell>
                  <TableCell className="font-mono text-[11px] text-slate-500 font-bold">{row.invoiceNumber}</TableCell>
                  <TableCell className="text-slate-500 text-sm">
                    {new Date(row.issuedAt).toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" })}
                  </TableCell>
                  <TableCell className="text-slate-500 text-sm">
                    {row.dueDate
                      ? new Date(row.dueDate).toLocaleDateString("en-AE", { day: "2-digit", month: "short", year: "numeric" })
                      : <span className="text-slate-300">—</span>}
                  </TableCell>
                  <TableCell className="text-right font-mono text-slate-700 font-bold">
                    {fmt(row.amount)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-emerald-600">
                    {fmt(row.amountPaid)}
                  </TableCell>
                  <TableCell className="text-right font-mono font-black text-rose-600">
                    {fmt(row.balance)}
                  </TableCell>
                  <TableCell className="text-center">
                    <span className={`px-2 py-0.5 rounded-lg text-[10px] font-black border ${
                      row.daysOutstanding > 90 ? "bg-rose-50 text-rose-700 border-rose-200" :
                      row.daysOutstanding > 60 ? "bg-orange-50 text-orange-700 border-orange-200" :
                      row.daysOutstanding > 30 ? "bg-amber-50 text-amber-700 border-amber-200" :
                      "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}>
                      {row.daysOutstanding}d
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className={`px-2.5 py-1 rounded-xl text-[10px] font-black border ${BUCKET_STYLE[row.bucket] ?? ""}`}>
                      {row.bucket}
                    </span>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
