"use server"

import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"

export async function getJobOrderDetailsForDrawer(id: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  const jobOrder = await prisma.jobOrder.findUnique({
    where: { id },
    include: {
      client: true,
      quotation: {
        include: {
          enquiry: {
            include: { client: true }
          }
        }
      },
      items: {
        include: {
          itemMaster: true
        }
      }
    }
  })

  if (!jobOrder) return null

  const client = jobOrder.client || jobOrder.quotation?.enquiry?.client

  return {
    id: jobOrder.id,
    jobOrderNumber: jobOrder.jobOrderNumber,
    status: jobOrder.status,
    startDate: jobOrder.startDate,
    dueDate: jobOrder.dueDate,
    assignedTo: jobOrder.assignedTo,
    totalPrice: jobOrder.totalPrice,
    clientName: client?.name || null,
    clientEmail: client?.email || null,
    items: jobOrder.items.map(i => ({
      description: i.itemMaster?.description || i.itemMaster?.itemCode || "Material Item",
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      totalPrice: i.totalPrice,
      unit: i.itemMaster?.unit || "PCS"
    }))
  }
}
