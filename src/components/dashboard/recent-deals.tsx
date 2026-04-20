/* eslint-disable @typescript-eslint/no-explicit-any */
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

import { Award, TrendingUp, Handshake } from "lucide-react"
import { prisma } from "@/lib/prisma"
import Link from "next/link"

export async function RecentDeals() {
  // Query the latest 5 approved job orders or quotations to represent "Recent Deals"
  const deals = await prisma.jobOrder.findMany({
    take: 5,
    orderBy: { startDate: 'desc' },
    include: {
      quotation: {
        include: {
          enquiry: {
            include: { client: { select: { id: true, name: true, clientCode: true, country: true, website: true } } }
          },
          quotationItems: true
        }
      }
    }
  })

  // Calculate sum from quotationItems
  const getDealTotal = (deal: any) => {
    if (!deal.quotation?.quotationItems) return 0;
    return deal.quotation.quotationItems.reduce((acc: number, item: any) => acc + (item.qty * item.unitPrice), 0);
  }

  // Calculate the sum of these recent deals just for the header metric
  const recentTotal = deals.reduce((sum, deal) => sum + getDealTotal(deal), 0)

  return (
    <Card className="rounded-[2.5rem] border-0 overflow-hidden h-full shadow-2xl bg-white">
      <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-10 px-10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-10 opacity-[0.03] text-[#17686F] scale-[1.5]">
           <Handshake className="h-32 w-32" />
        </div>
        <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1D3534]/50 flex items-center justify-between relative z-10">
          <span>Recent Acquisitions</span>
          <Award className="h-5 w-5 text-[#17686F]" /> 
        </CardTitle>
        <div className="mt-8 relative z-10">
          <p className="text-[10px] font-black text-[#17686F] uppercase tracking-widest mb-2">New Pipeline Value</p>
          <div className="text-5xl font-black tracking-tighter text-[#1D3534] flex items-baseline gap-2">
             <span className="text-2xl opacity-30 font-bold">AED</span>
             {recentTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-0">
        <div className="space-y-0 divide-y divide-white/5">
          {deals.length === 0 ? (
            <div className="p-10 text-center text-teal-200/50 text-xs font-medium">No recent deals found.</div>
          ) : (
            deals.map((deal) => (
              <Link href={`/dashboard/job-orders/${deal.id}`} key={deal.id} className="flex items-center justify-between p-8 px-10 hover:bg-[#F8F9FA]/50 transition-all group divide-y-0">
                <div className="flex items-center gap-6">
                  <div className="h-12 w-12 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center group-hover:scale-110 transition-transform group-hover:bg-[#17686F] group-hover:text-white group-hover:border-[#17686F] shadow-sm">
                     <TrendingUp className="h-5 w-5 text-[#17686F] group-hover:text-white transition-colors" />
                  </div>
                  <div className="space-y-1.5">
                     <p className="text-[14px] font-black text-[#1D3534] tracking-tight group-hover:text-[#17686F] transition-colors">
                       {deal.quotation?.enquiry?.client?.name || "Anonymous Node"}
                     </p>
                     <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest">
                       REF: {deal.quotation?.enquiry?.enquiryNumber || "N/A"}
                     </p>
                  </div>
                </div>
                <div className="text-right flex flex-col items-end gap-2">
                   <p className="text-[14px] font-black text-[#1D3534] leading-none">
                      AED {getDealTotal(deal).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                   </p>
                   <div className="h-0.5 w-4 bg-[#17686F] scale-x-0 group-hover:scale-x-100 transition-transform origin-right" />
                </div>
              </Link>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
