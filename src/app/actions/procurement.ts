"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import crypto from "node:crypto"

export async function createPurchaseOrder(data: {
  supplierId: string
  jobOrderId?: string
  type?: string
  items: { 
    description: string, 
    qty: number, 
    unitCost: number, 
    unit: string,
    itemMasterId?: string 
  }[]
  paymentTerms?: string
  leadTime?: string
  generalRemarks?: string
}) {
  const totalCost = data.items.reduce((acc, item) => acc + (item.qty * item.unitCost), 0)
  
  // Simple PO Number generation
  const counts = await prisma.$queryRaw`SELECT count(*)::int as count FROM "PurchaseOrder"` as { count: number }[]
  const count = counts[0]?.count || 0
  const poNumber = `PO-${new Date().getFullYear()}-${(count + 1).toString().padStart(4, '0')}`
  const poId = crypto.randomUUID()

  // Create PO using raw SQL to bypass stale Prisma client
  await prisma.$executeRaw`
    INSERT INTO "PurchaseOrder" (
      "id", "poNumber", "revision", "supplierId", "jobOrderId", "type", 
      "controlStatus", "deliveryStatus", "totalCost", "paymentTerms", 
      "leadTime", "generalRemarks", "createdAt", "updatedAt"
    ) VALUES (
      ${poId}, ${poNumber}, 0, ${data.supplierId}, ${data.jobOrderId || null}, 
      ${data.type || "JOB_ORDER"}, 'DRAFT', 'PENDING', ${totalCost}, 
      ${data.paymentTerms || null}, ${data.leadTime || null}, 
      ${data.generalRemarks || null}, NOW(), NOW()
    )
  `

  // Create items using raw SQL
  for (const item of data.items) {
    const itemId = crypto.randomUUID()
    await prisma.$executeRaw`
      INSERT INTO "PurchaseOrderItem" (
        "id", "poId", "itemMasterId", "description", "unit", 
        "qty", "unitCost", "totalValue", "receivedQty"
      ) VALUES (
        ${itemId}, ${poId}, ${item.itemMasterId || null}, ${item.description}, 
        ${item.unit}, ${item.qty}, ${item.unitCost}, ${item.qty * item.unitCost}, 0
      )
    `
  }

  revalidatePath("/dashboard/procurement")
  return { id: poId }
}

export async function updatePOStatusRaw(id: string, status: string) {
  // Determine if we are updating controlStatus or deliveryStatus
  const controlStatuses = ["DRAFT", "SENT_FOR_APPROVAL", "APPROVED", "REJECTED", "TO_BE_MODIFIED"]
  const deliveryStatuses = ["PENDING", "IN_PROGRESS", "PARTIAL_DELIVERY", "DELIVERED", "ON_HOLD", "CANCELLED"]

  if (controlStatuses.includes(status)) {
    await prisma.$executeRaw`UPDATE "PurchaseOrder" SET "controlStatus" = ${status}, "updatedAt" = NOW() WHERE id = ${id}`
  } else if (deliveryStatuses.includes(status)) {
    await prisma.$executeRaw`UPDATE "PurchaseOrder" SET "deliveryStatus" = ${status}, "updatedAt" = NOW() WHERE id = ${id}`
    
    // Logic: On Delivered, trigger Stock Receipt and Create GRN
    if (status === "DELIVERED") {
      const items = await prisma.$queryRaw`SELECT * FROM "PurchaseOrderItem" WHERE "poId" = ${id}` as any[]
      
      // 1. Generate GRN Number
      const grnCounts = await prisma.$queryRaw`SELECT count(*)::int as count FROM "GoodsReceiptNotice"` as { count: number }[]
      const grnCount = grnCounts[0]?.count || 0
      const grnNumber = `GRN-${new Date().getFullYear()}-${(grnCount + 1).toString().padStart(4, '0')}`
      const grnId = crypto.randomUUID()

      // 2. Create Goods Receipt Notice
      await prisma.$executeRaw`
        INSERT INTO "GoodsReceiptNotice" ("id", "grnNumber", "poId", "invoiceNumber", "receivedAt", "receivedBy")
        VALUES (${grnId}, ${grnNumber}, ${id}, ${"INV-" + grnNumber}, NOW(), 'System Admin')
      `

      for (const item of items) {
        // 3. Create Stock Movement
        const movementId = crypto.randomUUID()
        await prisma.$executeRaw`
          INSERT INTO "StockMovement" ("id", "material", "type", "quantity", "referenceId", "date")
          VALUES (${movementId}, ${item.description}, 'RECEIPT', ${item.qty}, ${id}, NOW())
        `

        // 4. Create GRN Item
        const grnItemId = crypto.randomUUID()
        await prisma.$executeRaw`
          INSERT INTO "GRNItem" ("id", "grnId", "poItemId", "qtyReceived", "addedToStock")
          VALUES (${grnItemId}, ${grnId}, ${item.id}, ${item.qty}, true)
        `

        // 5. Update PO Item received quantity
        await prisma.$executeRaw`
          UPDATE "PurchaseOrderItem" SET "receivedQty" = ${item.qty} WHERE id = ${item.id}
        `
      }
    }
  }

  revalidatePath(`/dashboard/procurement/${id}`)
  revalidatePath("/dashboard/procurement")
  revalidatePath("/dashboard/stock")
  return { success: true }
}

export async function handlePOUpdateAction(poId: string, status: string) {
  await updatePOStatusRaw(poId, status)
}

export async function deletePurchaseOrderRaw(id: string) {
  // Delete items first if needed (though Cascade should handle it, raw SQL might need explicit if FKs are strict)
  await prisma.$executeRaw`DELETE FROM "PurchaseOrderItem" WHERE "poId" = ${id}`
  await prisma.$executeRaw`DELETE FROM "PurchaseOrder" WHERE "id" = ${id}`
  
  revalidatePath("/dashboard/procurement")
  return { success: true }
}

// --- Stock Actions (Existing but could be rawed if needed) ---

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
