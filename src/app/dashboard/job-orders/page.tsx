/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { CreateJobOrderDialog } from "@/components/job-orders/create-job-order-dialog"
import { Plus } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"

export default async function JobOrdersPage() {
  const jobOrders = await prisma.jobOrder.findMany({
    orderBy: { startDate: 'desc' },
    include: {
      quotation: {
        include: {
          enquiry: {
            include: { client: { select: { id: true, name: true, clientCode: true, country: true } } }
          }
        }
      },
      invoices: { select: { id: true } },
      boqItems: true
    }
  })

  const approvedQuotations = await prisma.quotation.findMany({
    where: { 
      status: { in: ["APPROVED", "SENT"] },
      jobOrders: { none: {} }
    },
    include: {
      enquiry: {
        include: { client: { select: { id: true, name: true, clientCode: true, country: true } } }
      }
    }
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Production & Manufacturing Control"
        title="Job Operations"
        description="Real-time coordination and tracking of active manufacturing workflows."
      >
        <CreateJobOrderDialog quotations={approvedQuotations} customTrigger={
          <div className="rounded-2xl h-14 bg-gradient-to-br from-[#17686F] to-[#07292A] hover:shadow-xl hover:shadow-[#17686F]/20 text-white font-bold uppercase tracking-[0.2em] text-[10px] px-10 flex items-center gap-4 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Job Order
          </div>
        } />
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable columns={columns as any} data={jobOrders} filterColumn="id" searchPlaceholder="Search job orders..." />
      </div>
    </div>
  )
}
