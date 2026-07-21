export const dynamic = 'force-dynamic'

import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { PageHeader } from "@/components/layout/page-header"
import { Truck } from "lucide-react"

export default async function DeliveryOrdersPage() {
  const deliveryOrders = await prisma.deliveryOrder.findMany({
    take: 50,
    orderBy: [
      { date: 'desc' },
      { doNumber: 'desc' }
    ],
    include: {
      jobOrder: {
        include: {
          client: {
            select: { id: true, name: true }
          }
        }
      },
      items: true
    }
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Logistics & Dispatch"
        title="Delivery Orders"
        description="Track all outgoing shipments, delivery receipts, and logistical handovers."
        icon={Truck}
      >
        <div className="rounded-2xl h-12 bg-slate-100 text-slate-400 font-bold text-xs px-8 flex items-center justify-center cursor-not-allowed">
          Created via Job Orders
        </div>
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable columns={columns as any} data={deliveryOrders} filterColumn="doNumber" searchPlaceholder="Search DO number..." />
      </div>
    </div>
  )
}
