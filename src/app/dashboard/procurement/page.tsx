/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import Link from "next/link"
import { Plus, Layers, Box } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"

export default async function ProcurementPage() {
  const purchaseOrders = await prisma.purchaseOrder.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      supplier: true,
      jobOrder: {
        include: {
          quotation: {
            include: {
              enquiry: {
                include: { client: { select: { id: true, name: true, clientCode: true, country: true } } }
              }
            }
          }
        }
      }
    }
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Supply Chain & Acquisition"
        title="Procurement Center"
        description="Strategic material sourcing and purchase order management."
        icon={Plus}
      >
        <Link href="/dashboard/procurement/new">
          <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Procurement
          </div>
        </Link>
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable columns={columns as any} data={purchaseOrders} filterColumn="id" searchPlaceholder="Search POs..." />
      </div>

      {/* KPI SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <div className="bg-[#1D3534] text-white rounded-[2rem] p-10 shadow-2xl relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-[0.05] scale-[2.5] text-[#17686F] group-hover:scale-[3] transition-transform duration-[2000ms]">
               <Layers className="h-32 w-32" />
            </div>
            <div className="relative z-10 space-y-4">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]/80">System Readiness</h4>
               <p className="text-4xl font-black tracking-tight leading-none">Operational Nominal</p>
               <div className="h-1.5 w-12 bg-[#17686F] rounded-full scale-x-100 origin-left" />
            </div>
         </div>
         
         <div className="bg-white rounded-[2rem] p-10 shadow-xl shadow-slate-200/10 border border-slate-50 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-[0.05] scale-[2.5] text-[#17686F] group-hover:scale-[3] transition-transform duration-[2000ms]">
               <Box className="h-32 w-32" />
            </div>
            <div className="relative z-10 space-y-4">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300">Active Loadout</h4>
               <div className="flex items-baseline gap-3">
                 <span className="text-5xl font-black tracking-tighter text-[#1D3534]">
                    {purchaseOrders.filter((p: any) => p.status !== "DELIVERED").length.toString().padStart(2, '0')}
                 </span>
                 <span className="text-lg font-bold text-slate-400">PENDING POs</span>
               </div>
               <div className="h-1.5 w-12 bg-slate-100 group-hover:bg-[#17686F] transition-all duration-700 rounded-full" />
            </div>
         </div>
      </div>
    </div>
  )
}
