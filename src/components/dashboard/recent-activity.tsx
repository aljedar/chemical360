/* eslint-disable @typescript-eslint/no-explicit-any */
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { History, ChevronRight } from "lucide-react"

export async function RecentActivity() {
  const [
    recentEnquiries,
    recentQuotations,
    recentJobs,
    recentPOs,
    recentInvoices
  ] = await Promise.all([
    prisma.enquiry.findMany({
      where: {
        NOT: {
          description: "Auto-generated for Direct Quotation"
        }
      },
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: { id: true, enquiryNumber: true, status: true, createdAt: true }
    }),
    prisma.quotation.findMany({ take: 4, orderBy: { sentAt: 'desc' }, select: { id: true, quotationNumber: true, version: true, status: true, sentAt: true, createdAt: true } }),
    prisma.jobOrder.findMany({ take: 4, orderBy: { startDate: 'desc' }, select: { id: true, jobOrderNumber: true, status: true, startDate: true } }),
    prisma.purchaseOrder.findMany({ take: 4, orderBy: { createdAt: 'desc' }, select: { id: true, poNumber: true, deliveryStatus: true, createdAt: true } }),
    prisma.invoice.findMany({ take: 4, orderBy: { issuedAt: 'desc' }, select: { id: true, invoiceNumber: true, status: true, issuedAt: true } }),
  ])

  const activities = [
    ...recentEnquiries.map((e: any) => ({ type: 'Enquiry', typeCode: 'EN', title: e.enquiryNumber || `ENQ-${e.id.slice(0, 6)}`, status: e.status, date: e.createdAt, href: "/dashboard/enquiries", color: "text-[#17686F]", bg: "bg-[#17686F]/5" })),
    ...recentQuotations.map((q: any) => ({ type: 'Quotation', typeCode: 'QT', title: q.quotationNumber ? `${q.quotationNumber} (v${q.version})` : `Quote v${q.version}`, status: q.status, date: q.sentAt || q.createdAt || new Date(), href: "/dashboard/quotations", color: "text-violet-600", bg: "bg-violet-50" })),
    ...recentJobs.map((j: any) => ({ type: 'Job Order', typeCode: 'JO', title: j.jobOrderNumber || `JO-${j.id.slice(0, 6)}`, status: j.status, date: j.startDate || new Date(), href: "/dashboard/job-orders", color: "text-cyan-600", bg: "bg-cyan-50" })),
    ...recentPOs.map((p: any) => ({ type: 'Purchase Order', typeCode: 'PO', title: p.poNumber || `PO-${p.id.slice(0, 6)}`, status: p.deliveryStatus, date: p.createdAt || new Date(), href: "/dashboard/procurement", color: "text-rose-600", bg: "bg-rose-50" })),
    ...recentInvoices.map((i: any) => ({ type: 'Invoice', typeCode: 'IV', title: i.invoiceNumber || `INV-${i.id.slice(0, 6)}`, status: i.status, date: i.issuedAt || new Date(), href: "/dashboard/invoices", color: "text-emerald-600", bg: "bg-emerald-50" })),
  ].sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 10)

  return (
    <Card className="rounded-[2.5rem] border-slate-50 bg-white shadow-xl shadow-slate-200/20 overflow-hidden flex flex-col h-full">
      <CardHeader className="px-8 py-6 border-b border-slate-50 bg-[#F8F9FA]/50">
        <div className="flex items-center gap-4">
           <div className="h-10 w-10 bg-white rounded-xl flex items-center justify-center text-[#17686F] shadow-md shadow-slate-100 border border-slate-50">
              <History className="h-5 w-5" />
           </div>
           <div>
              <CardTitle className="text-xl font-black text-[#1D3534] tracking-tight leading-none">Operational Feed</CardTitle>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#17686F] mt-1.5 opacity-70">Real-time Pipeline activity</p>
           </div>
        </div>
      </CardHeader>
      <CardContent className="p-0 flex-1">
        <ScrollArea className="h-[400px] lg:h-[650px] w-full">
          <div className="divide-y divide-slate-50">
            {activities.map((activity, i) => (
              <Link 
                key={i} 
                href={activity.href}
                className="flex items-center justify-between px-8 py-3 hover:bg-slate-50/80 transition-all group"
              >
                <div className="flex items-center gap-4">
                   <div className={`h-9 w-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-all border ${activity.bg} ${activity.color} border-[#17686F]/10 group-hover:scale-105 shadow-sm`}>
                      <span className="text-[9px] font-black uppercase tracking-tighter">{activity.typeCode}</span>
                   </div>
                   <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                         <span className="text-[13px] font-bold text-slate-800 tracking-tight leading-none">{activity.title}</span>
                         <span className="text-[9px] font-bold text-slate-400 leading-none">{activity.type}</span>
                      </div>
                      <span className="text-[10px] font-medium text-slate-400 mt-0.5">
                        {new Date(activity.date).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                      </span>
                   </div>
                </div>
                <div className="flex items-center gap-4">
                   <Badge variant="outline" className="rounded-lg px-2.5 py-0.5 border-slate-100 bg-slate-50 text-[#1D3534] font-black text-[8px] tracking-widest uppercase group-hover:bg-[#17686F] group-hover:text-white transition-all duration-300 border-0 shadow-sm">
                     {activity.status}
                   </Badge>
                   <div className="h-8 w-8 flex items-center justify-center rounded-full bg-slate-50/50 opacity-0 group-hover:opacity-100 transition-all -translate-x-2 group-hover:translate-x-0 border border-slate-50">
                      <ChevronRight className="h-3 w-3 text-[#17686F]" />
                   </div>
                </div>
              </Link>
            ))}
            {activities.length === 0 && (
              <div className="p-20 text-center flex flex-col items-center gap-6">
                 <div className="h-20 w-20 bg-[#17686F]/5 rounded-full flex items-center justify-center">
                    <History className="h-10 w-10 text-[#17686F]/20" />
                 </div>
                 <p className="text-[13px] font-bold text-slate-300 tracking-widest uppercase">No Recent Activity Detected</p>
              </div>
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
