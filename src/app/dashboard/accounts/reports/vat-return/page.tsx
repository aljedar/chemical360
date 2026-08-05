"use client"

import * as React from "react"
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns"
import { Calculator, Download, Calendar, ArrowLeft, ExternalLink, ChevronDown, ChevronUp } from "lucide-react"
import { generateVATReturn, VATReturnData, VATLine } from "@/app/actions/tax"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { toast } from "sonner"
import { PreviewLink } from "@/components/shared/preview-link"
import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportVatReturnExcel, ExportOptions } from "@/lib/utils/excel-export"

/* ─── VAT Transaction detail table ─────────────────────────────────── */
function VATSectionRow({ 
  title, 
  lines, 
  amount, 
  vat, 
  type 
}: { 
  title: string; 
  lines: VATLine[]; 
  amount: number; 
  vat: number; 
  type: "output" | "input" 
}) {
  const [open, setOpen] = React.useState(false)

  return (
    <React.Fragment>
      <tr>
        <td className="p-4">
          <span className="font-medium text-slate-700">{title}</span>
          {lines.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-2 mt-1">No transactions in this period.</p>
          ) : (
            <div className="mt-3">
              <button
                onClick={() => setOpen(o => !o)}
                className="flex items-center gap-2 text-[11px] font-black text-slate-500 hover:text-[#17686F] transition-colors"
              >
                {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                {open ? "Hide" : "Show"} {lines.length} transaction{lines.length !== 1 ? "s" : ""}
              </button>
            </div>
          )}
        </td>
        <td className="p-4 text-right font-mono font-bold text-slate-900 align-top">
          {amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </td>
        <td className="p-4 text-right font-mono font-bold text-slate-900 align-top">
          {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </td>
      </tr>

      {open && lines.length > 0 && (
        <tr>
          <td colSpan={3} className="p-4 pt-0">
            <div className="rounded-xl border border-slate-100 overflow-hidden text-[12px]">
              <div className="grid grid-cols-[100px_1fr_1fr_auto_110px_110px] bg-slate-50 px-4 py-2 border-b border-slate-100 gap-3">
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Date</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Reference</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Description</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Source</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400 text-right">Base Amount</span>
                <span className="font-black text-[9px] uppercase tracking-widest text-slate-400 text-right">
                  {type === "output" ? "Output VAT" : "Input VAT"}
                </span>
              </div>

              {lines.map((l, i) => (
                <div
                  key={l.journalEntryId + i}
                  className="grid grid-cols-[100px_1fr_1fr_auto_110px_110px] items-center px-4 py-2.5 border-b border-slate-50 last:border-0 hover:bg-slate-50/60 gap-3"
                >
                  <span className="text-slate-500 font-medium">
                    {new Date(l.date).toLocaleDateString("en-GB")}
                  </span>

                  <PreviewLink
                    href={`/dashboard/accounts/journals`}
                    className="font-mono text-[#17686F] font-bold hover:underline flex items-center gap-1"
                    title="View journal entry"
                  >
                    {l.reference ?? "—"}
                    <ExternalLink className="h-3 w-3 opacity-60" />
                  </PreviewLink>

                  <span className="text-slate-500 truncate">{l.description ?? "—"}</span>

                  <div className="flex items-center gap-1.5">
                    {l.invoiceId && (
                      <PreviewLink
                        href={`/dashboard/invoices/${l.invoiceId}`}
                        className="px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 text-[10px] font-black hover:bg-sky-100 transition-colors flex items-center gap-1"
                      >
                        {l.invoiceNumber ?? "Invoice"}
                        <ExternalLink className="h-3 w-3" />
                      </PreviewLink>
                    )}
                    {l.billId && (
                      <PreviewLink
                        href={`/dashboard/accounts/vendor-bills`}
                        className="px-2 py-0.5 rounded-lg bg-violet-50 border border-violet-200 text-violet-700 text-[10px] font-black hover:bg-violet-100 transition-colors flex items-center gap-1"
                      >
                        {l.billNumber ?? "Bill"}
                        <ExternalLink className="h-3 w-3" />
                      </PreviewLink>
                    )}
                    {!l.invoiceId && !l.billId && (
                      <span className="text-[10px] text-slate-400 italic">{l.sourceType ?? "Manual"}</span>
                    )}
                  </div>

                  <span className={`text-right font-mono font-bold text-slate-700`}>
                    {l.baseAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                  <span className={`text-right font-mono font-bold ${type === "output" ? "text-rose-600" : "text-violet-600"}`}>
                    {l.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
              ))}

              <div className="grid grid-cols-[100px_1fr_1fr_auto_110px_110px] px-4 py-2.5 bg-slate-50 border-t border-slate-200 gap-3">
                <span className="col-span-4 font-black text-[10px] uppercase tracking-widest text-slate-500 self-center">
                  Period Total
                </span>
                <span className={`text-right font-mono font-black text-slate-800`}>
                  {lines.reduce((s, l) => s + l.baseAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span className={`text-right font-mono font-black text-lg ${type === "output" ? "text-rose-600" : "text-violet-600"}`}>
                  {lines.reduce((s, l) => s + l.vatAmount, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </td>
        </tr>
      )}
    </React.Fragment>
  )
}

/* ─── Main page ─────────────────────────────────────────────────────── */
export default function VATReturnPage() {
  const [data, setData] = React.useState<VATReturnData | null>(null)
  const [loading, setLoading] = React.useState(false)

  const [startDate, setStartDate] = React.useState<Date>(startOfMonth(subMonths(new Date(), 1)))
  const [endDate,   setEndDate]   = React.useState<Date>(endOfMonth(subMonths(new Date(), 1)))

  const fetchReport = async () => {
    setLoading(true)
    try {
      const result = await generateVATReturn(startDate, endDate)
      setData(result)
    } catch {
      toast.error("Failed to generate VAT report")
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => { fetchReport() }, [])

  const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 })

  const handleExcelExport = async (options: ExportOptions) => {
    if (!data) return
    await exportVatReturnExcel(
      {
        sales: {
          amount: data.sales.amount,
          vat: data.sales.vat,
          lines: data.sales.lines || []
        },
        purchases: {
          amount: data.purchases.amount,
          vat: data.purchases.vat,
          lines: data.purchases.lines || []
        },
        netVatDue: data.netVatDue,
        outputVat: data.sales.vat,
        inputVat: data.purchases.vat
      },
      {
        ...options,
        startDate,
        endDate
      }
    )
  }

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <a href="/dashboard/accounts">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </a>
        <PageHeader
          tagline="Taxation & Compliance"
          title="VAT Return Report"
          description="Aggregated Input and Output VAT with transaction-level splitup for FTA submission."
          icon={Calculator}
        />
        <div className="ml-auto flex items-center gap-2">
          {data && (
            <ExportReportModal
              title="VAT Return Report"
              totalRecords={(data.sales.lines?.length || 0) + (data.purchases.lines?.length || 0) + 3}
              pageSize={50}
              startDate={startDate}
              endDate={endDate}
              onExport={handleExcelExport}
            />
          )}
          <Button
            onClick={() => {
              const url = new URL('/dashboard/accounts/reports/vat-return/pdf', window.location.origin)
              if (startDate) url.searchParams.set('startDate', format(startDate, 'yyyy-MM-dd'))
              if (endDate) url.searchParams.set('endDate', format(endDate, 'yyyy-MM-dd'))
              window.open(url.toString(), '_blank')
            }}
            className="h-10 bg-[#17686F] hover:bg-[#1D3534] text-white font-bold text-xs shadow-md shadow-[#17686F]/20"
          >
            <Download className="mr-1.5 h-4 w-4" /> Export PDF
          </Button>
        </div>
      </div>

      {/* Date picker with Quick Presets */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 space-y-4 bg-slate-50">
          {/* Presets Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-2">Quick Tax Period:</span>
            <button
              onClick={() => {
                const s = startOfMonth(new Date());
                const e = endOfMonth(new Date());
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Current Month ({format(new Date(), "MMM yyyy")})
            </button>

            <button
              onClick={() => {
                const s = startOfMonth(subMonths(new Date(), 1));
                const e = endOfMonth(subMonths(new Date(), 1));
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Previous Month ({format(subMonths(new Date(), 1), "MMM yyyy")})
            </button>

            <button
              onClick={() => {
                const s = new Date(new Date().getFullYear(), 3, 1);
                const e = new Date(new Date().getFullYear(), 5, 30);
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Q2 (Apr – Jun)
            </button>

            <button
              onClick={() => {
                const s = new Date(new Date().getFullYear(), 6, 1);
                const e = new Date(new Date().getFullYear(), 8, 30);
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Q3 (Jul – Sep)
            </button>

            <button
              onClick={() => {
                const s = new Date(new Date().getFullYear(), 0, 1);
                const e = new Date(new Date().getFullYear(), 11, 31);
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Full Year {new Date().getFullYear()}
            </button>
          </div>

          <div className="flex items-center gap-6 pt-2 border-t border-slate-200/60">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period Start</p>
              <input
                type="date"
                value={format(startDate, "yyyy-MM-dd")}
                onChange={e => setStartDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period End</p>
              <input
                type="date"
                value={format(endDate, "yyyy-MM-dd")}
                onChange={e => setEndDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <Button
              onClick={fetchReport}
              disabled={loading}
              className="mt-5 h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold uppercase tracking-widest px-6"
            >
              {loading ? "Calculating..." : "Generate Return"}
            </Button>
          </div>
        </div>

        {data && (
          <div className="p-10 max-w-5xl mx-auto">

            {/* Header */}
            <div className="border-b-2 border-slate-900 pb-8 mb-8 flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tighter mb-2">VAT Return Form 201</h1>
                <p className="text-sm font-medium text-slate-500">Federal Tax Authority (FTA) Format</p>
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 mb-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-bold text-slate-700">
                    {new Date(data.periodStart).toLocaleDateString("en-GB")} – {new Date(data.periodEnd).toLocaleDateString("en-GB")}
                  </span>
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Generated: {new Date().toLocaleDateString("en-GB")} {new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </div>

            {/* Box 1 — Output VAT */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">1</div>
                Output VAT (Sales &amp; Other Outputs)
              </h3>
              {/* Full-width bordered box wrapping the entire section */}
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
                <div className="rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">Amount (AED)</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">VAT (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <VATSectionRow 
                        title="1a. Standard rated supplies in UAE (5%)"
                        lines={data.sales.lines}
                        amount={data.sales.amount}
                        vat={data.sales.vat}
                        type="output"
                      />
                      <tr className="bg-slate-50">
                        <td className="p-4 font-black text-slate-900 text-right">Total Output VAT</td>
                        <td className="p-4"></td>
                        <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{fmt(data.sales.vat)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Box 2 — Input VAT */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">2</div>
                Input VAT (Purchases &amp; Other Inputs)
              </h3>
              {/* Full-width bordered box wrapping the entire section */}
              <div style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 16 }}>
                <div className="rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr>
                        <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">Amount (AED)</th>
                        <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-44">VAT (AED)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <VATSectionRow 
                        title="2a. Standard rated expenses in UAE (5%)"
                        lines={data.purchases.lines}
                        amount={data.purchases.amount}
                        vat={data.purchases.vat}
                        type="input"
                      />
                      <tr className="bg-slate-50">
                        <td className="p-4 font-black text-slate-900 text-right">Total Input VAT Recoverable</td>
                        <td className="p-4"></td>
                        <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{fmt(data.purchases.vat)}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Box 3 — Net VAT */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center text-xs">3</div>
                Net VAT Due
              </h3>
              <div className={`border-2 rounded-2xl p-6 flex items-center justify-between ${
                data.netVatDue > 0 ? "bg-red-50/50 border-red-100" : "bg-emerald-50/50 border-emerald-100"
              }`}>
                <div>
                  <p className="font-bold text-slate-900 mb-1">
                    {data.netVatDue > 0 ? "Net VAT Payable to FTA" : "Net VAT Refundable from FTA"}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    Output VAT {fmt(data.sales.vat)} − Input VAT {fmt(data.purchases.vat)}
                  </p>
                </div>
                <div className={`text-4xl font-black font-mono tracking-tighter ${
                  data.netVatDue > 0 ? "text-red-600" : "text-emerald-600"
                }`}>
                  {fmt(Math.abs(data.netVatDue))} <span className="text-lg text-slate-400 font-bold ml-1">AED</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
