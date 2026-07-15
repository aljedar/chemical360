export const dynamic = 'force-dynamic'
/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { CreateJobOrderDialog } from "@/components/job-orders/create-job-order-dialog"
import { Plus } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"

export default async function JobOrdersPage() {
  const jobOrders = await prisma.jobOrder.findMany({
    take: 50,
    orderBy: { id: 'desc' },
    include: {
      quotation: {
        select: {
          id: true,
          quotationNumber: true,
          enquiry: {
            include: { client: { select: { id: true, name: true, clientCode: true, country: true } } }
          }
        }
      },
      client: {
        select: { id: true, name: true, clientCode: true, country: true }
      },
      invoices: { select: { id: true } },
      boqItems: true,
      items: { include: { itemMaster: true, deliveryItems: true } }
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

  const employees = await prisma.employee.findMany({
    select: { id: true, name: true, lastName: true, department: true, employeeCode: true },
    orderBy: { name: 'asc' }
  })

  const clients = await prisma.client.findMany({
    select: { id: true, name: true, clientCode: true },
    orderBy: { name: 'asc' }
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Production & Manufacturing Control"
        title="Job Operations"
        description="Real-time coordination and tracking of active manufacturing workflows."
        icon={Plus}
      >
        <CreateJobOrderDialog quotations={approvedQuotations} employees={employees} clients={clients} customTrigger={
          <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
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
