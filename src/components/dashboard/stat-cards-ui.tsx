"use client"

import * as React from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Briefcase, Receipt, ArrowUpRight, Target, TrendingUp, Plus } from "lucide-react"
import Link from "next/link"
import { cn } from "@/lib/utils"
import { Area, AreaChart, Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts"
import { getFlagUrl } from "@/lib/countries"

interface StatCardProps {
  title: string
  value: string
  label: string
  icon: React.ElementType
  href: string
  color: string
  bg: string
  marker: string
  chartData?: { amount: number }[]
}

function SmallStatCard({ title, value, label, icon: Icon, href, color, bg, marker, chartData }: StatCardProps) {
  return (
    <Link href={href} className="group block h-full">
      <Card className="rounded-[2rem] border-0 bg-white transition-all duration-500 group-hover:shadow-xl group-hover:shadow-slate-200/50 p-6 h-full relative overflow-hidden group min-h-[160px]">
        <div className={cn("absolute -right-4 -bottom-4 w-20 h-20 rounded-full blur-[40px] opacity-0 group-hover:opacity-20 transition-opacity", marker)} />
        
        <div className="flex flex-col h-full relative z-10">
          <div className="flex justify-between items-start mb-4">
            <div className={cn(
              "h-10 w-10 rounded-xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 shadow-sm",
              bg, color
            )}>
              <Icon className="h-5 w-5" />
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-300 opacity-0 group-hover:opacity-100 transition-all" />
          </div>
          
          <div className="mt-2 space-y-1">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 group-hover:text-[#17686F] transition-colors">{title}</p>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black text-[#1D3534] tracking-tighter">{value}</span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-slate-300">{label}</span>
            </div>
          </div>

          <div style={{ height: '40px', width: '100%', marginTop: '12px', overflow: 'hidden' }}>
            {chartData && (
              <ResponsiveContainer width="100%" height={40} minWidth={0} minHeight={0}>
                <AreaChart
                  data={chartData}
                  margin={{ top: 2, right: 2, left: 2, bottom: 2 }}
                >
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="currentColor"
                    fill="currentColor"
                    fillOpacity={0.08}
                    strokeWidth={2}
                    className={color}
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}

export function StatCardsUI({ data }: { data: any }) { // eslint-disable-line @typescript-eslint/no-explicit-any
  const { 
    openEnquiries, 
    activeJobs, 
    unpaidInvoices, 
    totalRevenue, 
    monthlyRevenue = 0,
    activeQuots, 
    recentDealsValue,
    revenueChartData = [],
    monthlyRevenueChartData = [],
    recentDeals = [],
    sparklineData = {}
  } = data

  const [revenuePeriod, setRevenuePeriod] = React.useState<"month" | "all">("month")

  const displayRevenue = revenuePeriod === "month" ? monthlyRevenue : totalRevenue
  const activeRevenueChartData = revenuePeriod === "month" ? monthlyRevenueChartData : revenueChartData

  return (
    <div className="space-y-6">
      {/* TOP ROW: 4 SMALL CARDS */}
      <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <SmallStatCard 
          title="Open Enquiries" 
          value={openEnquiries.toString().padStart(2, '0')} 
          label="Active" 
          icon={FileText} 
          href="/dashboard/enquiries" 
          color="text-[#17686F]" 
          bg="bg-[#17686F]/10" 
          marker="bg-[#17686F]" 
          chartData={sparklineData.enquiries}
        />
        <SmallStatCard 
          title="Total Operational Jobs" 
          value={activeJobs.toString().padStart(2, '0')} 
          label="Ongoing" 
          icon={Briefcase} 
          href="/dashboard/job-orders" 
          color="text-amber-500" 
          bg="bg-amber-50" 
          marker="bg-amber-400" 
          chartData={sparklineData.jobs}
        />
        <SmallStatCard 
          title="Unpaid Invoices" 
          value={unpaidInvoices.toString().padStart(2, '0')} 
          label="Receivables" 
          icon={Receipt} 
          href="/dashboard/invoices" 
          color="text-rose-500" 
          bg="bg-rose-50" 
          marker="bg-rose-400" 
          chartData={sparklineData.invoices}
        />
        <SmallStatCard 
          title="Live Pipeline" 
          value={activeQuots.toString().padStart(2, '0')} 
          label="Quotations" 
          icon={Target} 
          href="/dashboard/quotations" 
          color="text-cyan-500" 
          bg="bg-cyan-50" 
          marker="bg-cyan-400" 
          chartData={sparklineData.pipeline}
        />
      </div>

      {/* BOTTOM ROW: 2 LARGE CARDS */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-2">
        {/* BIG TAB 1: TOTAL EARNED REVENUE & PERFORMANCE */}
        <Card className="rounded-[2.5rem] border-0 bg-white p-10 shadow-sm relative overflow-hidden group">
          <div className="flex flex-col h-full relative z-10 text-slate-900">
            <div className="flex justify-between items-start mb-4 text-slate-900">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]">Total Earned Revenue</p>
                  <div className="flex items-center bg-slate-100 p-0.5 rounded-full border border-slate-200/60">
                    <button
                      type="button"
                      onClick={() => setRevenuePeriod("month")}
                      className={cn(
                        "text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full transition-all cursor-pointer",
                        revenuePeriod === "month" 
                          ? "bg-[#17686F] text-white shadow-sm" 
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      This Month
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevenuePeriod("all")}
                      className={cn(
                        "text-[9px] font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-full transition-all cursor-pointer",
                        revenuePeriod === "all" 
                          ? "bg-[#17686F] text-white shadow-sm" 
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      All Time
                    </button>
                  </div>
                </div>
                <h3 className="text-4xl font-black text-[#1D3534] tracking-tighter">
                  <span className="text-xl opacity-30 mr-1">AED</span>
                  {displayRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h3>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-[#17686F]/10 text-[#17686F] flex items-center justify-center">
                <TrendingUp className="h-6 w-6" />
              </div>
            </div>

            <div className="h-[260px] w-full relative">
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
                <BarChart data={activeRevenueChartData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#17686F" opacity={0.1} />
                  <XAxis 
                    dataKey="name" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fill: '#64748B', fontWeight: '600' }} 
                    dy={10}
                  />
                  <YAxis 
                     axisLine={false}
                     tickLine={false}
                     tick={{ fontSize: 10, fill: '#64748B', fontWeight: '600' }}
                     tickFormatter={(value) => `${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                     dx={-10}
                  />
                  <Tooltip 
                    cursor={{ fill: '#17686F', opacity: 0.05 }}
                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)', color: '#1D3534', fontWeight: 'bold' }}
                    formatter={(value: any) => [`AED ${(value || 0).toLocaleString()}`, 'Revenue']} // eslint-disable-line @typescript-eslint/no-explicit-any
                  />
                  <Bar 
                    dataKey="amount" 
                    fill="#17686F" 
                    radius={[6, 6, 0, 0]} 
                    maxBarSize={48}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Card>

        {/* BIG TAB 2: RECENT DEALS */}
        <Card className="rounded-[2.5rem] border-0 bg-white p-10 shadow-sm relative overflow-hidden">
          <div className="flex flex-col h-full">
            <div className="flex justify-between items-start mb-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F] mb-2">Recent Acquisitions</p>
                <h3 className="text-4xl font-black text-[#1D3534] tracking-tighter">
                  <span className="text-xl opacity-30 mr-1">AED</span>
                  {recentDealsValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </h3>
              </div>
              <Link href="/dashboard/enquiries/new">
                <Button className="rounded-xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all">
                  <Plus className="h-5 w-5" /> New Enquiry
                </Button>
              </Link>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto pr-2 custom-scrollbar">
               {recentDeals.map((deal: any, i: number) => ( // eslint-disable-line @typescript-eslint/no-explicit-any
                 <div key={i} className="flex items-center justify-between p-4 rounded-2xl hover:bg-slate-50 transition-colors group">
                    <div className="flex items-center gap-4">
                       <div className="h-10 w-10 rounded-xl bg-[#17686F]/5 border border-[#17686F]/10 flex items-center justify-center text-[#17686F] font-bold text-xs shadow-sm">
                          {deal.clientName.substring(0, 2).toUpperCase()}
                       </div>
                       <div>
                          <div className="flex items-center gap-2">
                             <div className="w-6 h-4 overflow-hidden rounded-sm border border-slate-100">
                               {/* eslint-disable-next-line @next/next/no-img-element */}
                               <img 
                                 src={getFlagUrl(deal.country || "")} 
                                 alt={deal.country || ""} 
                                 className="w-full h-full object-cover"
                               />
                             </div>
                             <p className="text-sm font-bold text-[#1D3534] truncate max-w-[180px]">{deal.clientName}</p>
                          </div>
                          <p className="text-[10px] font-bold text-[#17686F] uppercase tracking-widest">{deal.reference}</p>
                       </div>
                    </div>
                    <p className="text-sm font-black text-[#1D3534] whitespace-nowrap">AED {deal.value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                 </div>
               ))}
               {recentDeals.length === 0 && (
                 <div className="text-center py-10 opacity-20 font-black uppercase text-xs tracking-widest text-[#1D3534]">
                   No Recent Deals
                 </div>
               )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
