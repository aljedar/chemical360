import { getAPAgingReport } from "@/app/actions/aging"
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

import { getApAgingReport } from "@/app/actions/reports"
import { ApAgingExportButton } from "./ap-aging-export"
import { ReportToolbar } from "@/components/reports/report-toolbar"

export const dynamic = "force-dynamic"

export default async function APAgingReportPage({
  searchParams,
}: {
  searchParams?: Promise<{ startDate?: string, endDate?: string }> | { startDate?: string, endDate?: string }
}) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {}
  const startDateStr = resolvedParams.startDate;
  const endDateStr = resolvedParams.endDate;
  const startDate = startDateStr ? new Date(startDateStr) : undefined;
  const endDate = endDateStr ? new Date(endDateStr) : undefined;
  const { data, totals } = await getAPAgingReport(startDate, endDate)

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Accounts Payable"
        title="AP Aging Report"
        description="View outstanding vendor bills and liabilities categorized by days overdue."
        icon={Clock}
      >
        <div className="flex items-center gap-3">
          <ReportToolbar
            reportType="date-range"
            pdfEndpoint="/dashboard/accounts/reports/ap-aging/pdf"
          >
            <ApAgingExportButton data={data} totals={totals} />
          </ReportToolbar>
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden p-8">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent border-b border-slate-100">
              <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Vendor / Supplier</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Current</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">1 - 30 Days</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">31 - 60 Days</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">61 - 90 Days</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">&gt; 90 Days</TableHead>
              <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Total Balance</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-slate-400 font-medium">No outstanding vendor bills found.</TableCell>
              </TableRow>
            ) : (
              data.map((row) => (
                <TableRow key={row.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                  <TableCell className="font-bold text-slate-700">{row.name}</TableCell>
                  <TableCell className="text-right font-mono text-slate-600">{row.current > 0 ? row.current.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                  <TableCell className="text-right font-mono text-amber-600">{row.days_1_30 > 0 ? row.days_1_30.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                  <TableCell className="text-right font-mono text-orange-600">{row.days_31_60 > 0 ? row.days_31_60.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                  <TableCell className="text-right font-mono text-red-500">{row.days_61_90 > 0 ? row.days_61_90.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                  <TableCell className="text-right font-mono font-bold text-red-600">{row.days_90_plus > 0 ? row.days_90_plus.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}</TableCell>
                  <TableCell className="text-right font-mono font-bold text-slate-900 bg-slate-50/50">{row.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                </TableRow>
              ))
            )}
            
            {data.length > 0 && (
              <TableRow className="border-t-2 border-slate-200 hover:bg-transparent">
                <TableCell className="font-black text-slate-900 uppercase tracking-widest text-xs">Total</TableCell>
                <TableCell className="text-right font-mono font-bold text-slate-900">{totals.current.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                <TableCell className="text-right font-mono font-bold text-amber-600">{totals.days_1_30.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                <TableCell className="text-right font-mono font-bold text-orange-600">{totals.days_31_60.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                <TableCell className="text-right font-mono font-bold text-red-500">{totals.days_61_90.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                <TableCell className="text-right font-mono font-black text-red-600">{totals.days_90_plus.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                <TableCell className="text-right font-mono font-black text-blue-600 bg-blue-50/30 text-lg">{totals.total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
