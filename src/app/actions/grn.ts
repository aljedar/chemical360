"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import crypto from "node:crypto"

export async function getActivePurchaseOrders() {
  // Returns approved POs that are not yet fully delivered
  return await prisma.purchaseOrder.findMany({
    include: {
      supplier: true,
      items: true,
      receipts: {
        include: {
          items: true
        },
        orderBy: {
          receivedAt: 'desc'
        }
      }
    },
    orderBy: {
      poNumber: 'desc'
    }
  })
}

export async function createManualGRN(data: {
  poId: string,
  invoiceNumber: string,
  receivedBy?: string,
  notes?: string,
  items: { 
    poItemId: string, 
    qtyReceived: number 
  }[]
}) {
  // 1. Generate GRN Number: JSF/GRN/01, JSF/GRN/02, etc.
  const counts = await prisma.$queryRaw`SELECT count(*)::int as count FROM "GoodsReceiptNotice"` as { count: number }[]
  const count = counts[0]?.count || 0
  const grnNumber = `JSF/GRN/${(count + 1).toString().padStart(2, '0')}`
  const grnId = crypto.randomUUID()

  // 2. Create Goods Receipt Notice
  await prisma.$executeRaw`
    INSERT INTO "GoodsReceiptNotice" (
      "id", "grnNumber", "poId", "invoiceNumber", "receivedAt", "receivedBy", "notes"
    ) VALUES (
      ${grnId}, ${grnNumber}, ${data.poId}, ${data.invoiceNumber}, NOW(), ${data.receivedBy || 'System Admin'}, ${data.notes || null}
    )
  `

  let allReceived = true

  for (const item of data.items) {
    if (item.qtyReceived <= 0) continue

    // 3. Create GRN Item record
    const grnItemId = crypto.randomUUID()
    await prisma.$executeRaw`
      INSERT INTO "GRNItem" ("id", "grnId", "poItemId", "qtyReceived", "addedToStock")
      VALUES (${grnItemId}, ${grnId}, ${item.poItemId}, ${item.qtyReceived}, true)
    `

    // 4. Update PO Item received quantity
    // First get current receivedQty
    const poItem = await prisma.purchaseOrderItem.findUnique({
      where: { id: item.poItemId }
    })
    
    if (poItem) {
      const newReceivedQty = poItem.receivedQty + item.qtyReceived
      await prisma.$executeRaw`
        UPDATE "PurchaseOrderItem" SET "receivedQty" = ${newReceivedQty} WHERE id = ${item.poItemId}
      `
      
      if (newReceivedQty < poItem.qty) {
        allReceived = false
      }

      // 5. Create Stock Movement (Only if itemMasterId is present)
      if (poItem.itemMasterId) {
        const movementId = crypto.randomUUID()
        await prisma.$executeRaw`
          INSERT INTO "StockMovement" ("id", "itemMasterId", "material", "type", "quantity", "referenceId", "date")
          VALUES (${movementId}, ${poItem.itemMasterId}, ${poItem.description}, 'GRN', ${item.qtyReceived}, ${data.poId}, NOW())
        `
      }
    }
  }

  // 6. Update PO delivery status by checking ALL items
  const allItems = await prisma.purchaseOrderItem.findMany({
    where: { poId: data.poId }
  })
  
  const totalAllReceived = allItems.every(it => it.receivedQty >= it.qty)
  const totalAnyReceived = allItems.some(it => it.receivedQty > 0)
  
  const finalStatus = totalAllReceived ? "DELIVERED" : (totalAnyReceived ? "PARTIAL_DELIVERY" : "PENDING")
  
  await prisma.$executeRaw`
    UPDATE "PurchaseOrder" SET "deliveryStatus" = ${finalStatus}, "updatedAt" = NOW() WHERE id = ${data.poId}
  `

  revalidatePath("/dashboard/procurement")
  revalidatePath("/dashboard/stock")
  
  return { success: true, grnNumber, grnId }
}

export async function getGRNDetails(grnId: string) {
  return await prisma.goodsReceiptNotice.findUnique({
    where: { id: grnId },
    include: {
      purchaseOrder: {
        include: {
          supplier: true,
          items: true
        }
      },
      items: {
        include: {
          poItem: true
        }
      }
    }
  })
}

export async function getGRNHistory(poId: string) {
  return await prisma.goodsReceiptNotice.findMany({
    where: { poId },
    include: {
      purchaseOrder: {
        include: {
          supplier: true,
          items: true
        }
      },
      items: {
        include: {
          poItem: true
        }
      }
    },
    orderBy: {
      receivedAt: 'desc'
    }
  })
}

export async function getGRNByPO(poId: string) {
  return await prisma.goodsReceiptNotice.findFirst({
    where: { poId },
    include: {
      purchaseOrder: {
        include: {
          supplier: true
        }
      },
      items: {
        include: {
          poItem: true
        }
      }
    }
  })
}
