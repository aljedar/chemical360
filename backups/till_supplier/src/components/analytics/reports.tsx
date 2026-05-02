/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { getVATSummary } from "@/app/actions/analytics"
import { Button } from "@/components/ui/button"
import { Calendar } from "lucide-react"
import { Separator } from "@/components/ui/separator"

export function VATSummaryReport() {
  const [dates] = React.useState({
    start: new Date(new Date().getFullYear(), 0, 1), // Start of year
    end: new Date()
  })
  const [data, setData] = React.useState<any>(null)
  
  React.useEffect(() => {
    async function load() {
      const res = await getVATSummary(dates.start, dates.end)
      setData(res)
    }
    load()
  }, [dates])

  return (
    <Card className="rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/20 bg-white overflow-hidden h-full flex flex-col group">
      <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/30 pb-6 pt-10 px-10">
        <div className="flex items-center justify-between">
           <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]/40 flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#17686F] animate-pulse" />
              Fiscal Intelligence{" // "}VAT Summary
           </CardTitle>
           <Badge variant="outline" className="text-[9px] rounded-full border-[#17686F]/10 text-[#17686F] uppercase font-black tracking-widest bg-[#17686F]/5 px-3">Year 2026</Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-8 space-y-10 p-10 flex-1">
        <div className="grid grid-cols-1 gap-6">
           <div className="p-8 bg-slate-50/50 rounded-[2rem] border border-slate-100 transition-all duration-500 group-hover:bg-white group-hover:shadow-lg group-hover:shadow-slate-100/50 space-y-4 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-slate-100/50 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-110" />
              <p className="text-[10px] font-black text-[#17686F]/40 uppercase tracking-[0.2em] relative z-10">Aggregate Sales Volume</p>
              <p className="text-3xl font-black text-[#1D3534] tracking-tighter relative z-10">
                <span className="text-sm opacity-30 mr-1">AED</span>
                {data?.totalSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
              </p>
           </div>
           
           <div className="flex flex-col gap-2 p-8 bg-gradient-to-br from-[#17686F] to-[#008F72] rounded-[2rem] shadow-lg shadow-[#17686F]/20 relative overflow-hidden group/card transition-transform duration-500 hover:scale-[1.02]">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 relative z-10">Projected VAT (5%) Liability</span>
              <p className="text-3xl font-black text-white tracking-tighter relative z-10">
                <span className="text-sm opacity-50 mr-1">AED</span>
                {data?.totalVAT.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
              </p>
           </div>
        </div>

        <div className="space-y-6">
           <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-[0.2em]">
              <span className="text-[#17686F]/40">Processed Registry Units</span>
              <span className="text-[#1D3534] bg-slate-100 px-3 py-1 rounded-full">{data?.invoiceCount?.toString().padStart(2, '0') || '00'} Items</span>
           </div>
           <Separator className="bg-slate-50" />
           <div className="flex justify-start items-center gap-3 pt-2">
              <div className="h-8 w-8 rounded-full bg-slate-50 flex items-center justify-center text-[#17686F]">
                <Calendar className="h-3.5 w-3.5" />
              </div>
              <span className="text-[10px] font-black uppercase text-[#17686F]/40 tracking-[0.2em]">Full Fiscal Reporting Cycle Active</span>
           </div>
        </div>
        
        <Button 
          variant="outline" 
          className="w-full rounded-2xl h-14 bg-white text-[#1D3534] border-slate-100 font-black uppercase text-[10px] tracking-[0.2em] hover:bg-[#17686F] hover:text-white hover:border-[#17686F] transition-all duration-500 shadow-sm" 
          onClick={() => window.print()}
        >
           Generate Hardware Copy
        </Button>
      </CardContent>
    </Card>
  )
}
