"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

// --- Procurement Actions ---

export async function createPurchaseOrder(data: {
  supplierId: string
  jobOrderId: string
  items: { material: string, qty: number, unitCost: number }[]
}) {
  const totalCost = data.items.reduce((acc, item) => acc + (item.qty * item.unitCost), 0)
  
  const po = await prisma.purchaseOrder.create({
    data: {
      supplierId: data.supplierId,
      jobOrderId: data.jobOrderId,
      items: JSON.stringify(data.items),
      totalCost,
      status: "SENT"
    }
  })

  revalidatePath("/dashboard/procurement")
  return po
}

export async function updatePOStatus(id: string, status: string) {
  const po = await prisma.purchaseOrder.findUnique({
    where: { id },
    include: { jobOrder: true }
  })

  if (!po) throw new Error("PO not found")

  await prisma.purchaseOrder.update({
    where: { id },
    data: { status }
  })

  // Logic: On Delivered, trigger Stock Receipt
  if (status === "DELIVERED") {
    const items = JSON.parse(po.items)
    for (const item of items) {
      await prisma.stockMovement.create({
        data: {
          material: item.material,
          type: "RECEIPT",
          quantity: item.qty,
          referenceId: po.id
        }
      })
    }
  }

  revalidatePath(`/dashboard/procurement/${id}`)
  revalidatePath("/dashboard/stock")
  return { success: true }
}

// --- Stock Actions ---

export async function issueStock(data: {
  material: string
  quantity: number
  referenceId?: string
}) {
  await prisma.stockMovement.create({
    data: {
      material: data.material,
      type: "ISSUE",
      quantity: data.quantity,
      referenceId: data.referenceId
    }
  })

  revalidatePath("/dashboard/stock")
  revalidatePath("/dashboard/job-orders")
  return { success: true }
}

export async function receiveStock(data: {
  material: string
  quantity: number
  referenceId?: string
}) {
  await prisma.stockMovement.create({
    data: {
      material: data.material,
      type: "RECEIPT",
      quantity: data.quantity,
      referenceId: data.referenceId
    }
  })

  revalidatePath("/dashboard/stock")
  revalidatePath("/dashboard/procurement")
  return { success: true }
}

export async function handlePOUpdateAction(poId: string, status: string) {
  await updatePOStatus(poId, status)
}
