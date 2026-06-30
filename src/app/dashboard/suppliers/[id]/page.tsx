import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { Building2, Globe, Mail, Phone, ExternalLink, ShieldCheck, Tag, Calendar, FileText, History } from "lucide-react"
import { getFlagUrl } from "@/lib/countries"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/layout/page-header"
import { cn, getSupplierClassColor } from "@/lib/utils"
import { ExportAuditButton } from "@/components/suppliers/export-audit-button"

export default async function SupplierProfilePage({ params }: { params: { id: string } }) {
  const supplier = await prisma.supplier.findUnique({
    where: { id: params.id },
    include: {
      auditLogs: {
        orderBy: { createdAt: "desc" },
        take: 10
      }
    }
  })

  if (!supplier) notFound()

  return (
    <div className="p-8 space-y-12 pb-24">
      <PageHeader 
        tagline="Supplier Identification & Metadata"
        title={supplier.name}
        description={`Supplier Profile for ${supplier.supplierCode || "PENDING"}`}
        icon={Building2}
      >
        <div className="flex gap-3">
           <a href={`/dashboard/suppliers/${supplier.id}/history`} className="h-10 px-4 inline-flex items-center justify-center bg-white border border-slate-200 text-[#17686F] text-[11px] font-black uppercase tracking-widest rounded-xl hover:bg-slate-50 transition-colors shadow-sm hover:shadow-md">
              <History className="h-4 w-4 mr-2" />
              History
           </a>
           <ExportAuditButton supplier={supplier} />
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* MAIN INFO */}
        <div className="lg:col-span-2 space-y-8">
          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden p-10">
            <h3 className="text-sm font-black text-[#1e1b4b] uppercase tracking-widest mb-8 flex items-center gap-2">
               <FileText className="h-4 w-4 text-[#17686F]" /> Scope of Work & Capabilities
            </h3>
            <p className="text-slate-600 leading-relaxed font-medium">
              {supplier.scopeOfWork || "No detailed scope of work defined for this supplier."}
            </p>
            
            {supplier.tags && (
              <div className="mt-8 flex flex-wrap gap-2">
                {supplier.tags.split(' ').map(tag => (
                  <Badge key={tag} variant="secondary" className="bg-slate-50 text-slate-500 font-bold border-slate-100">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden p-10">
             <h3 className="text-sm font-black text-[#1e1b4b] uppercase tracking-widest mb-8 flex items-center gap-2">
               <ShieldCheck className="h-4 w-4 text-[#17686F]" /> Compliance & Classification
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Audit Reference</p>
                  <p className="font-bold text-slate-700">{supplier.auditReferenceNo || "NOT AUDITED"}</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">System Classification</p>
                  <Badge className={cn("font-black h-7 px-3", getSupplierClassColor(supplier.class))}>
                    CLASS {supplier.class}
                  </Badge>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</p>
                  <p className="font-bold text-[#17686F]">{supplier.status}</p>
               </div>
               <div className="space-y-1">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Added On</p>
                  <p className="font-bold text-slate-700">{new Date(supplier.createdAt).toLocaleDateString()}</p>
               </div>
            </div>
          </div>
        </div>

        {/* SIDEBAR INFO */}
        <div className="space-y-8">
           <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden p-8">
              <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6">Contact & Origin</h3>
              <div className="space-y-6">
                 <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                       <Globe className="h-5 w-5 text-slate-400" />
                    </div>
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Location</p>
                       <div className="flex items-center gap-2">
                          <img src={getFlagUrl(supplier.country || "")} className="h-3 w-4 rounded-[1px]" />
                          <p className="text-sm font-bold text-slate-700">{supplier.country}</p>
                       </div>
                    </div>
                 </div>

                 <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                       <Mail className="h-5 w-5 text-slate-400" />
                    </div>
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Email Address</p>
                       <p className="text-sm font-bold text-slate-700">{supplier.email || "—"}</p>
                    </div>
                 </div>

                 <div className="flex items-center gap-4">
                    <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center">
                       <Phone className="h-5 w-5 text-slate-400" />
                    </div>
                    <div>
                       <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Phone Number</p>
                       <p className="text-sm font-bold text-slate-700">{supplier.phone || "—"}</p>
                    </div>
                 </div>

                 {supplier.website && (
                   <a href={supplier.website.startsWith('http') ? supplier.website : `https://${supplier.website}`} target="_blank" className="flex items-center justify-between p-4 bg-[#17686F]/5 rounded-2xl border border-[#17686F]/10 group hover:bg-[#17686F] transition-all">
                      <div className="flex items-center gap-3">
                         <ExternalLink className="h-4 w-4 text-[#17686F] group-hover:text-white" />
                         <span className="text-xs font-bold text-[#17686F] group-hover:text-white">Visit Website</span>
                      </div>
                      <ChevronRight className="h-4 w-4 text-[#17686F] group-hover:text-white" />
                   </a>
                 )}
              </div>
           </div>
        </div>
      </div>
    </div>
  )
}

import { ChevronRight } from "lucide-react"
