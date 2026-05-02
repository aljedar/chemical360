import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { History, Building2, User, Calendar, MessageSquare, ArrowRight } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

export default async function SupplierHistoryPage({ params }: { params: { id: string } }) {
  const supplier = await prisma.supplier.findUnique({
    where: { id: params.id },
    include: {
      auditLogs: {
        orderBy: { createdAt: "desc" }
      }
    }
  })

  if (!supplier) notFound()

  const getActionColor = (action: string) => {
    switch (action) {
      case "APPROVAL": return "text-emerald-500 bg-emerald-50 border-emerald-100"
      case "STATUS_CHANGE": return "text-[#17686F] bg-slate-50 border-slate-100"
      case "REGISTRATION": return "text-indigo-500 bg-indigo-50 border-indigo-100"
      default: return "text-slate-500 bg-slate-50 border-slate-100"
    }
  }

  return (
    <div className="p-8 space-y-12 pb-24">
      <PageHeader 
        tagline="Governance & Transparency"
        title="Audit History"
        description={`Full traceability log for ${supplier.name}`}
        icon={History}
      />

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
         <div className="p-10">
            <div className="relative space-y-12 before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-px before:bg-slate-100">
               {supplier.auditLogs.map((log) => (
                 <div key={log.id} className="relative pl-14 group">
                    {/* DOT */}
                    <div className="absolute left-0 top-1 h-10 w-10 rounded-xl bg-white border border-slate-100 shadow-sm flex items-center justify-center z-10 group-hover:border-[#17686F] transition-colors">
                       <History className="h-4 w-4 text-slate-300 group-hover:text-[#17686F]" />
                    </div>

                    <div className="space-y-4">
                       <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div className="space-y-1">
                             <div className="flex items-center gap-3">
                                <span className={cn("px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest border", getActionColor(log.action))}>
                                   {log.action.replace('_', ' ')}
                                </span>
                                <span className="text-xs font-bold text-slate-400">
                                   {format(new Date(log.createdAt), 'MMMM d, yyyy • HH:mm')}
                                </span>
                             </div>
                             <h4 className="text-sm font-black text-slate-700 tracking-tight">
                                {log.fromStatus ? (
                                  <div className="flex items-center gap-2">
                                     <span className="text-slate-400">{log.fromStatus}</span>
                                     <ArrowRight className="h-3 w-3 text-slate-300" />
                                     <span className="text-[#17686F]">{log.toStatus}</span>
                                  </div>
                                ) : (
                                  <span>Initial Status: <span className="text-indigo-500">{log.toStatus}</span></span>
                                )}
                             </h4>
                          </div>
                          
                          <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                             <User className="h-3 w-3 text-slate-400" />
                             <span className="text-[10px] font-black text-slate-600 uppercase tracking-widest">
                                {log.userName || "System"}
                             </span>
                          </div>
                       </div>

                       {log.notes && (
                         <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 flex gap-4">
                            <MessageSquare className="h-4 w-4 text-slate-300 shrink-0 mt-1" />
                            <p className="text-sm font-medium text-slate-600 leading-relaxed italic-none">
                               {log.notes}
                            </p>
                         </div>
                       )}
                    </div>
                 </div>
               ))}
            </div>
         </div>
      </div>
    </div>
  )
}
