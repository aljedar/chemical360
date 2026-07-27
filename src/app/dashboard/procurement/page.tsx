/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import Link from "next/link"
import { Plus, Layers, Box, ClipboardCheck, Loader2, Download, History, Package } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { NewGRNDialog } from "@/components/procurement/new-grn-dialog"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"

export const dynamic = 'force-dynamic'

export default async function ProcurementPage() {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard")
  }

  // Fetching via raw query to include GRN check
  const purchaseOrdersRaw = await prisma.$queryRaw`
    SELECT 
      po.*,
      s.name as "supplierName",
      s.country as "supplierCountry",
      s.class as "supplierClass",
      s."supplierCode" as "supplierCode",
      c.name as "clientName",
      jo."jobOrderNumber" as "jobOrderNumber",
      (SELECT g."grnNumber" FROM "GoodsReceiptNotice" g WHERE g."poId" = po.id LIMIT 1) as "grnNumber"
    FROM "PurchaseOrder" po
    LEFT JOIN "Supplier" s ON po."supplierId" = s.id
    LEFT JOIN "JobOrder" jo ON po."jobOrderId" = jo.id
    LEFT JOIN "Quotation" q ON jo."quotationId" = q.id
    LEFT JOIN "Enquiry" e ON q."enquiryId" = e.id
    LEFT JOIN "Client" c ON e."clientId" = c.id
    ORDER BY po."createdAt" DESC
  ` as any[]

  // Map raw data to the expected format
  const purchaseOrders = purchaseOrdersRaw.map(po => ({
    ...po,
    createdAt: po.createdAt ? new Date(po.createdAt) : new Date(),
    updatedAt: po.updatedAt ? new Date(po.updatedAt) : new Date(),
    supplier: po.supplierName ? { 
      name: po.supplierName, 
      country: po.supplierCountry, 
      class: po.supplierClass, 
      supplierCode: po.supplierCode 
    } : null,
    jobOrder: po.jobOrderId ? {
      id: po.jobOrderId,
      jobOrderNumber: po.jobOrderNumber,
      quotation: { enquiry: { client: { name: po.clientName } } }
    } : null,
    grnNumber: po.grnNumber
  }))

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Supply Chain & Acquisition"
        title="Purchase Orders"
        description="Strategic material sourcing and purchase order management."
        icon={Plus}
      >
        <div className="flex items-center gap-4">
          <NewGRNDialog />
          <Link href="/dashboard/procurement/new">
            <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
              <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Procurement
            </div>
          </Link>
        </div>
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable 
          columns={columns as any} 
          data={purchaseOrders} 
          filterColumn="poNumber" 
          searchPlaceholder="Search PO Number..." 
        />
      </div>

      {/* KPI SECTION */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-10">
         <div className="bg-[#1D3534] text-white rounded-[2rem] p-10 shadow-2xl relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-[0.05] scale-[2.5] text-[#17686F] group-hover:scale-[3] transition-transform duration-[2000ms]">
               <Layers className="h-32 w-32" />
            </div>
            <div className="relative z-10 space-y-4">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]/80">Operation Queue</h4>
               <div className="flex items-baseline gap-3">
                 <span className="text-5xl font-black tracking-tighter text-white">
                    {purchaseOrders.filter((p: any) => p.deliveryStatus !== "DELIVERED").length.toString().padStart(2, '0')}
                 </span>
                 <span className="text-lg font-bold text-[#17686F]">PENDING DELIVERY</span>
               </div>
               <div className="h-1.5 w-12 bg-[#17686F] rounded-full scale-x-100 origin-left" />
            </div>
         </div>
         
         <div className="bg-white rounded-[2rem] p-10 shadow-xl shadow-slate-200/10 border border-slate-50 relative overflow-hidden group">
            <div className="absolute -right-4 -bottom-4 opacity-[0.05] scale-[2.5] text-[#17686F] group-hover:scale-[3] transition-transform duration-[2000ms]">
               <Box className="h-32 w-32" />
            </div>
            <div className="relative z-10 space-y-4">
               <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-300">Approved Registry</h4>
               <div className="flex items-baseline gap-3">
                 <span className="text-5xl font-black tracking-tighter text-[#1D3534]">
                    {purchaseOrders.filter((p: any) => p.controlStatus === "APPROVED").length.toString().padStart(2, '0')}
                 </span>
                 <span className="text-lg font-bold text-slate-400">TOTAL APPROVED</span>
               </div>
               <div className="h-1.5 w-12 bg-slate-100 group-hover:bg-[#17686F] transition-all duration-700 rounded-full" />
            </div>
         </div>
      </div>
    </div>
  )
}
