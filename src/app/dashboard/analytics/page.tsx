/* eslint-disable @typescript-eslint/no-explicit-any */
import { getAnalyticsData } from "@/app/actions/analytics"
import { EnquiryStatsChart, QuotationStatsChart, RevenueStatsChart } from "@/components/analytics/charts"
import { VATSummaryReport } from "@/components/analytics/reports"
import { KPICard } from "@/components/analytics/kpi-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { TrendingUp, Clock, Users, Award, Database } from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"

export default async function AnalyticsPage() {
  const data = await getAnalyticsData()

  // Calc growth roughly for display
  const totalRevenue = data.revenueStats.reduce((a, b) => a + b.revenue, 0)
  const firstMonthRevenue = data.revenueStats[0]?.revenue || 1
  const growth = ((totalRevenue / firstMonthRevenue) * 10).toFixed(0)

  return (
    <div className="space-y-10 py-8 px-10 bg-[#FBFCFD]/50 min-h-screen">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <PageHeader 
          tagline="Strategic Intelligence"
          title="Business Insights"
          description="Quantitative analysis and operational performance metrics for CHEMICAL 360."
        />
        
        <div className="flex items-center gap-4 bg-white px-6 py-4 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group">
           <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#17686F] transition-all duration-500 group-hover:h-full h-1/3 my-auto rounded-full" />
           <div className="h-3 w-3 rounded-full bg-[#17686F] animate-pulse shadow-[0_0_10px_rgba(23,104,111,0.5)]" />
           <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]/40 leading-none">Intelligence Status</span>
              <span className="text-[11px] font-black text-[#1D3534] mt-1.5 uppercase tracking-tight">Real-time Data Stream Active</span>
           </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <KPICard 
          title="Yield Velocity" 
          value={`${data.avgConversionTime} d`} 
          icon={Clock} 
          description="Avg Lead-to-Order Cycle" 
          trend="+2.4% vs last Q"
        />
        <KPICard 
          title="Growth Velocity" 
          value={`${growth}%`} 
          icon={TrendingUp} 
          description="Projected Annual Scale" 
        />
        <KPICard 
          title="Pipeline Volume" 
          value={`${data.enquiryStats.reduce((a, b: any) => a + b.count, 0)}`} 
          icon={Users} 
          description="Gross Strategic Inquiries" 
          trend="+12 Units"
        />
         <KPICard 
          title="Portfolio Equity" 
          value={`AED ${(data.revenueStats.reduce((a, b: any) => a + b.revenue, 0) / 1000).toFixed(1)}k`} 
          icon={Award} 
          description="Realized Operational Revenue" 
        />
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
           <RevenueStatsChart data={data.revenueStats} />
        </div>
        <div className="lg:col-span-4">
           <QuotationStatsChart data={data.quoteStats} />
        </div>
      </div>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
           <EnquiryStatsChart data={data.enquiryStats} />
        </div>
        <div className="lg:col-span-4">
           <Card className="rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/20 h-full bg-white overflow-hidden flex flex-col group">
              <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/30 py-10 px-10">
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]/40 flex items-center justify-between">
                   <span>Strategic Partners Portfolio</span>
                   <Database className="h-5 w-5 text-[#17686F] transition-transform group-hover:rotate-12" />
                </CardTitle>
                <p className="text-[16px] font-black text-[#1D3534] mt-2 uppercase tracking-tight">Revenue Contribution Scale</p>
              </CardHeader>
              <CardContent className="p-10 flex-1">
                 <div className="space-y-10">
                    {data.topClients.map((client: any, idx: number) => (
                       <div key={idx} className="space-y-4 group/item">
                          <div className="flex items-center justify-between">
                             <div className="flex items-center gap-3 min-w-0">
                                <div className="h-6 w-1 bg-[#17686F] rounded-full transition-all group-hover/item:h-8" />
                                <p className="text-[13px] font-extrabold text-[#1D3534] tracking-tight truncate uppercase group-hover/item:text-[#17686F] transition-colors">{client.name}</p>
                             </div>
                             <p className="text-[13px] font-black text-[#17686F] tracking-tighter">AED {client.amount.toLocaleString()}</p>
                          </div>
                          <div className="h-2 bg-slate-50 rounded-full overflow-hidden relative border border-slate-100/50 shadow-inner">
                             <div 
                               className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#17686F] to-[#008F72] rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(23,104,111,0.3)]" 
                               style={{ width: `${(client.amount / (data.topClients[0]?.amount || 1)) * 100}%` }}
                             />
                          </div>
                       </div>
                    ))}
                    {data.topClients.length === 0 && (
                       <div className="flex flex-col items-center gap-4 py-20">
                          <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center text-slate-200">
                             <Database className="h-8 w-8" />
                          </div>
                          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-300">Null Partner Matrix</p>
                       </div>
                    )}
                 </div>
              </CardContent>
           </Card>
        </div>
        <div className="lg:col-span-4">
           <VATSummaryReport />
        </div>
      </div>
    </div>
  )
}
