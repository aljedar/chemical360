import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { PurchaseOrderForm } from "@/components/procurement/purchase-order-form"

export default async function EditPOPage({ params }: { params: { id: string } }) {
  const po = await prisma.purchaseOrder.findUnique({
    where: { id: params.id },
    include: {
      items: true,
      supplier: true,
    }
  })

  if (!po) notFound()

  // Fetch necessary data for the form
  const suppliers = await prisma.supplier.findMany({
    orderBy: { name: 'asc' }
  })
  
  const jobOrders = await prisma.jobOrder.findMany({
    where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
    include: {
      quotation: {
        include: {
          enquiry: {
            include: {
              client: true
            }
          }
        }
      }
    },
    orderBy: { startDate: 'desc' }
  })

  const itemMasters = await prisma.itemMaster.findMany({
    orderBy: { itemCode: 'asc' }
  })

  const users = await prisma.user.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' }
  })

  return (
    <div className="py-4 px-10">
      <PurchaseOrderForm 
        suppliers={suppliers}
        jobOrders={jobOrders}
        itemMasters={itemMasters}
        users={users}
        initialData={po}
      />
    </div>
  )
}
