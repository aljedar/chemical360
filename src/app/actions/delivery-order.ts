"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function createDeliveryOrder(jobOrderId: string, data: {
  doNumber: string,
  date: Date,
  remarks?: string,
  items: { jobOrderItemId: string, qtyDelivered: number }[]
}) {
  const result = await prisma.$transaction(async (tx) => {
    // 1. Create the DO header
    const doHeader = await tx.deliveryOrder.create({
      data: {
        doNumber: data.doNumber,
        jobOrderId,
        date: data.date,
        remarks: data.remarks,
        status: "ISSUED",
        items: {
          create: data.items.map(item => ({
            jobOrderItemId: item.jobOrderItemId,
            qtyDelivered: item.qtyDelivered
          }))
        }
      }
    })

    return doHeader
  })

  revalidatePath(`/dashboard/job-orders/${jobOrderId}`)
  revalidatePath("/dashboard/delivery-orders")
  return result
}

export async function getNextDONumber() {
  const lastDO = await prisma.deliveryOrder.findFirst({
    orderBy: { doNumber: 'desc' }
  })

  if (!lastDO) return "JSF-DO-25-01 REVO"

  // JSF-DO-25-05 REVO -> 05
  const parts = lastDO.doNumber.split('-')
  if (parts.length >= 3) {
    const numPart = parts[2].split(' ')[0]
    const nextNum = parseInt(numPart) + 1
    return `JSF-DO-25-${nextNum.toString().padStart(2, '0')} REVO`
  }

  return `JSF-DO-25-${Math.floor(Math.random() * 1000)} REVO`
}

export async function getDeliveryOrder(id: string) {
  return await prisma.deliveryOrder.findUnique({
    where: { id },
    include: {
      jobOrder: {
        include: {
          quotation: {
            include: {
              enquiry: {
                include: { client: true }
              }
            }
          },
          items: {
            include: { itemMaster: true }
          }
        }
      },
      items: {
        include: {
          jobOrderItem: {
            include: { itemMaster: true }
          }
        }
      }
    }
  })
}
