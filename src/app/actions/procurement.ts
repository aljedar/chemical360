"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import crypto from "node:crypto"

export async function createPurchaseOrder(data: {
  supplierId: string
  jobOrderId?: string
  type?: string
  items: { 
    id?: string,
    description: string, 
    qty: number, 
    unitCost: number, 
    unit: string,
    itemMasterId?: string 
  }[]
  paymentTerms?: string
  leadTime?: string
  generalRemarks?: string
  authorizedBy?: string
  authorizedBySignature?: string
}) {
  try {
    const totalCost = data.items.reduce((acc, item) => acc + (Number(item.qty) * Number(item.unitCost)), 0)
    
    if (isNaN(totalCost)) {
      return { success: false, message: "Invalid calculation: check quantities and costs" }
    }

    return await prisma.$transaction(async (tx) => {
      // Simple PO Number generation
      const counts = await tx.$queryRaw`SELECT count(*)::int as count FROM "PurchaseOrder"` as { count: number }[]
      const count = counts[0]?.count || 0
      const poNumber = `PO-${new Date().getFullYear()}-${(count + 1).toString().padStart(4, '0')}`
      const poId = crypto.randomUUID()

      // Create PO using raw SQL
      await tx.$executeRaw`
        INSERT INTO "PurchaseOrder" (
          "id", "poNumber", "revision", "supplierId", "jobOrderId", "type", 
          "controlStatus", "deliveryStatus", "totalCost", "paymentTerms", 
          "leadTime", "generalRemarks", "authorizedBy", "authorizedBySignature", 
          "createdAt", "updatedAt"
        ) VALUES (
          ${poId}, ${poNumber}, 0, ${data.supplierId}, ${data.jobOrderId || null}, 
          ${data.type || "JOB_ORDER"}, 'SENT_FOR_APPROVAL', 'PENDING', ${totalCost}, 
          ${data.paymentTerms || null}, ${data.leadTime || null}, 
          ${data.generalRemarks || null}, ${data.authorizedBy || null}, 
          ${data.authorizedBySignature || null}, NOW(), NOW()
        )
      `

      // Create items using raw SQL
      for (const item of data.items) {
        const itemId = crypto.randomUUID()
        await tx.$executeRaw`
          INSERT INTO "PurchaseOrderItem" (
            "id", "poId", "itemMasterId", "description", "unit", 
            "qty", "unitCost", "totalValue", "receivedQty"
          ) VALUES (
            ${itemId}, ${poId}, ${item.itemMasterId || null}, ${item.description}, 
            ${item.unit}, ${item.qty}, ${item.unitCost}, ${item.qty * item.unitCost}, 0
          )
        `
      }

      return { success: true, id: poId }
    })
  } catch (error) {
    console.error("Failed to create PO:", error)
    throw error
  } finally {
    revalidatePath("/dashboard/procurement")
  }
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
      const po = await prisma.purchaseOrder.findUnique({ where: { id } })
      if (!po || po.controlStatus !== "APPROVED") {
        return { success: false, message: "Purchase Order must be APPROVED before generating GRN" }
      }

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

export async function updatePurchaseOrder(id: string, data: {
  supplierId: string
  jobOrderId?: string
  type?: string
  items: { 
    id?: string,
    description: string, 
    qty: number, 
    unitCost: number, 
    unit: string,
    itemMasterId?: string 
  }[]
  paymentTerms?: string
  leadTime?: string
  generalRemarks?: string
  authorizedBy?: string
  authorizedBySignature?: string
}) {
  console.log("Updating PO:", id, "with data:", JSON.stringify(data, null, 2))
  try {
    const totalCost = data.items.reduce((acc, item) => acc + (Number(item.qty) * Number(item.unitCost)), 0)

    if (isNaN(totalCost)) {
      return { success: false, message: "Invalid calculation: check quantities and costs" }
    }

    return await prisma.$transaction(async (tx) => {
      // 1. Update PO core data
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          supplierId: data.supplierId,
          jobOrderId: data.jobOrderId || null,
          type: data.type || "JOB_ORDER",
          totalCost,
          controlStatus: 'SENT_FOR_APPROVAL',
          deliveryStatus: 'PENDING',
          paymentTerms: data.paymentTerms || null,
          leadTime: data.leadTime || null,
          generalRemarks: data.generalRemarks || null,
          authorizedBy: data.authorizedBy || null,
          authorizedBySignature: data.authorizedBySignature || null,
          revision: { increment: 1 },
          updatedAt: new Date()
        }
      })

      // 2. Synchronize items
      const existingItems = await tx.purchaseOrderItem.findMany({ where: { poId: id } })
      const existingIds = existingItems.map(i => i.id)
      const incomingIds = data.items.map(i => i.id).filter(Boolean) as string[]

      // Items to delete (only if they don't have receipts)
      const toDelete = existingIds.filter(id => !incomingIds.includes(id))
      for (const deleteId of toDelete) {
        // Check if item has receipts before deleting
        const hasReceipts = await tx.gRNItem.findFirst({ where: { poItemId: deleteId } })
        if (hasReceipts) {
          throw new Error("Cannot remove items that have already been received. Please adjust quantities instead.")
        }
        await tx.purchaseOrderItem.delete({ where: { id: deleteId } })
      }

      // Update or Create items
      for (const item of data.items) {
        if (item.id) {
          await tx.purchaseOrderItem.update({
            where: { id: item.id },
            data: {
              itemMasterId: item.itemMasterId || null,
              description: item.description,
              unit: item.unit,
              qty: item.qty,
              unitCost: item.unitCost,
              totalValue: Number(item.qty) * Number(item.unitCost),
            }
          })
        } else {
          await tx.purchaseOrderItem.create({
            data: {
              poId: id,
              itemMasterId: item.itemMasterId || null,
              description: item.description,
              unit: item.unit,
              qty: item.qty,
              unitCost: item.unitCost,
              totalValue: Number(item.qty) * Number(item.unitCost),
              receivedQty: 0
            }
          })
        }
      }

      return { success: true }
    })
  } catch (error: any) {
    console.error("Failed to update PO:", error)
    const msg = error instanceof Error ? error.message : String(error)
    return { success: false, message: msg || "Failed to update purchase order" }
  } finally {
    revalidatePath(`/dashboard/procurement/${id}`)
    revalidatePath("/dashboard/procurement")
  }
}

export async function approvePurchaseOrder(id: string, name: string, signature: string) {
  try {
    await prisma.purchaseOrder.update({
      where: { id },
      data: {
        controlStatus: "APPROVED",
        approvedBy: name,
        approvedBySignature: signature,
        updatedAt: new Date()
      }
    })
    
    revalidatePath(`/dashboard/procurement/${id}`)
    revalidatePath("/dashboard/procurement")
    return { success: true }
  } catch (error) {
    console.error("Failed to approve PO:", error)
    return { success: false, message: "Approval failed" }
  }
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

export async function getFullPurchaseOrder(id: string) {
  try {
    const po = await prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        items: true,
        supplier: true,
        jobOrder: {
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
          }
        }
      }
    })
    return po
  } catch (error) {
    console.error("Failed to fetch full PO:", error)
    return null
  }
}
