"use client"

import * as React from "react"
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns"
import { Calculator, FileText, Download, Building2, Calendar, FileCheck2, ArrowLeft } from "lucide-react"
import { generateVATReturn, VATReturnData } from "@/app/actions/tax"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/layout/page-header"
import { toast } from "sonner"
import Link from "next/link"

export default function VATReturnPage() {
  const [data, setData] = React.useState<VATReturnData | null>(null)
  const [loading, setLoading] = React.useState(false)

  // Default to last month
  const [startDate, setStartDate] = React.useState<Date>(startOfMonth(subMonths(new Date(), 1)))
  const [endDate, setEndDate] = React.useState<Date>(endOfMonth(subMonths(new Date(), 1)))

  const fetchReport = async () => {
    setLoading(true)
    try {
      const result = await generateVATReturn(startDate, endDate)
      setData(result)
    } catch (error) {
      toast.error("Failed to generate VAT report")
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    fetchReport()
  }, [])

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/accounts">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Taxation & Compliance"
          title="VAT Return Report"
          description="Aggregated Input and Output VAT ready for Federal Tax Authority (FTA) submission."
          icon={Calculator}
        />
        <div className="ml-auto flex items-center gap-2">
          <Button variant="outline" onClick={() => window.print()} className="h-10 rounded-xl gap-2 font-bold text-xs uppercase tracking-widest text-slate-600">
            <Download className="h-4 w-4" /> Export PDF
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period Start</p>
              <input 
                type="date" 
                value={format(startDate, 'yyyy-MM-dd')} 
                onChange={(e) => setStartDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period End</p>
              <input 
                type="date" 
                value={format(endDate, 'yyyy-MM-dd')} 
                onChange={(e) => setEndDate(new Date(e.target.value))}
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
          <div className="p-10 max-w-4xl mx-auto">
            
            {/* FTA Form Header */}
            <div className="border-b-2 border-slate-900 pb-8 mb-8 flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-black text-slate-900 tracking-tighter mb-2">VAT Return Form 201</h1>
                <p className="text-sm font-medium text-slate-500">Federal Tax Authority (FTA) Format</p>
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100 mb-2">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span className="text-sm font-bold text-slate-700">
                    {format(data.periodStart, "dd MMM yyyy")} - {format(data.periodEnd, "dd MMM yyyy")}
                  </span>
                </div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Generated: {format(new Date(), "dd MMM yyyy HH:mm")}</p>
              </div>
            </div>

            {/* Form Box 1: Output VAT */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center">1</div>
                Output VAT (Sales & Other Outputs)
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                      <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-40">Amount (AED)</th>
                      <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-40">VAT (AED)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-4 font-medium text-slate-700">1a. Standard rated supplies in UAE (5%)</td>
                      <td className="p-4 text-right font-mono font-bold text-slate-900">{data.sales.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-4 text-right font-mono font-bold text-slate-900">{data.sales.vat.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-4 font-black text-slate-900 text-right">Total Output VAT</td>
                      <td className="p-4"></td>
                      <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{data.sales.vat.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form Box 2: Input VAT */}
            <div className="mb-8">
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center">2</div>
                Input VAT (Purchases & Other Inputs)
              </h3>
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="text-left font-black uppercase tracking-widest text-[10px] text-slate-500 p-4">Description</th>
                      <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-40">Amount (AED)</th>
                      <th className="text-right font-black uppercase tracking-widest text-[10px] text-slate-500 p-4 w-40">VAT (AED)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <tr>
                      <td className="p-4 font-medium text-slate-700">2a. Standard rated expenses in UAE (5%)</td>
                      <td className="p-4 text-right font-mono font-bold text-slate-900">{data.purchases.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                      <td className="p-4 text-right font-mono font-bold text-slate-900">{data.purchases.vat.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                    <tr className="bg-slate-50">
                      <td className="p-4 font-black text-slate-900 text-right">Total Input VAT Recoverable</td>
                      <td className="p-4"></td>
                      <td className="p-4 text-right font-mono font-black text-slate-900 text-lg">{data.purchases.vat.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form Box 3: Net VAT */}
            <div>
              <h3 className="text-sm font-black uppercase tracking-widest text-[#17686F] mb-4 flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-[#17686F]/10 flex items-center justify-center">3</div>
                Net VAT Due
              </h3>
              <div className={`border-2 rounded-2xl p-6 flex items-center justify-between ${
                data.netVatDue > 0 ? 'bg-red-50/50 border-red-100' : 'bg-emerald-50/50 border-emerald-100'
              }`}>
                <div>
                  <p className="font-bold text-slate-900 mb-1">
                    {data.netVatDue > 0 ? 'Net VAT Payable to FTA' : 'Net VAT Refundable from FTA'}
                  </p>
                  <p className="text-xs font-medium text-slate-500">
                    {data.netVatDue > 0 ? '(Total Output VAT exceeds Input VAT)' : '(Total Input VAT exceeds Output VAT)'}
                  </p>
                </div>
                <div className={`text-4xl font-black font-mono tracking-tighter ${
                  data.netVatDue > 0 ? 'text-red-600' : 'text-emerald-600'
                }`}>
                  {Math.abs(data.netVatDue).toLocaleString(undefined, {minimumFractionDigits: 2})} <span className="text-lg text-slate-400 font-bold ml-1">AED</span>
                </div>
              </div>
            </div>

          </div>
        )}
      </div>
    </div>
  )
}
