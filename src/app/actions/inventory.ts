"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getInventoryRegistry() {
  try {
    const items = await prisma.itemMaster.findMany({
      include: {
        stockBatches: true
      },
      orderBy: { itemCode: 'asc' }
    })

    return items.map(item => ({
      id: item.id,
      code: item.itemCode || "N/A",
      description: item.description || "No Description",
      unit: item.unit || "PCS",
      family: item.family || "General",
      totalQuantity: (item.stockBatches || []).reduce((acc, batch) => acc + (batch.quantityRemaining || 0), 0),
      batches: (item.stockBatches || []).filter(b => (b.quantityRemaining || 0) > 0)
    })).filter(item => item.totalQuantity > 0)
  } catch (error) {
    console.error("Failed to fetch inventory:", error)
    return []
  }
}

export async function processGRN(data: {
  grnNumber: string
  poId: string
  invoiceNumber: string
  items: {
    poItemId: string
    itemId: string
    qtyReceived: number
    batchNumber: string
    addToStock: boolean
  }[]
}) {
  try {
    const grn = await prisma.$transaction(async (tx) => {
      const newGrn = await tx.goodsReceiptNotice.create({
        data: {
          grnNumber: data.grnNumber,
          poId: data.poId,
          invoiceNumber: data.invoiceNumber,
          items: {
            create: data.items.map(item => ({
              poItemId: item.poItemId,
              qtyReceived: item.qtyReceived,
              batchId: item.batchNumber,
              addedToStock: item.addToStock
            }))
          }
        }
      })

      // Update Stock if requested
      for (const item of data.items) {
        if (item.addToStock) {
          // Create or Update Batch
          const batch = await tx.stockBatch.upsert({
            where: {
              itemMasterId_batchNumber: {
                itemMasterId: item.itemId,
                batchNumber: item.batchNumber
              }
            },
            create: {
              itemMasterId: item.itemId,
              batchNumber: item.batchNumber,
              quantityReceived: item.qtyReceived,
              quantityRemaining: item.qtyReceived
            },
            update: {
              quantityReceived: { increment: item.qtyReceived },
              quantityRemaining: { increment: item.qtyReceived }
            }
          })

          // Record Movement
          await tx.stockMovement.create({
            data: {
              itemMasterId: item.itemId,
              batchId: batch.id,
              type: "GRN",
              quantity: item.qtyReceived,
              referenceId: data.grnNumber,
              linkType: "STOCK", // or from PO
              date: new Date()
            }
          })
        }

        // Update PO Item received qty
        await tx.purchaseOrderItem.update({
          where: { id: item.poItemId },
          data: { receivedQty: { increment: item.qtyReceived } }
        })
      }

      return newGrn
    })

    revalidatePath("/dashboard/stock")
    return { success: true, grn }
  } catch (error: any) {
    console.error("GRN Processing Error:", error)
    return { success: false, error: error.message }
  }
}

export async function processMIN(data: {
  minNumber: string
  linkType: "JO" | "MRO"
  linkId?: string
  requestedBy: string
  remarks?: string
  items: {
    itemId: string
    batchNumber: string
    quantity: number
  }[]
}) {
  try {
    const min = await prisma.$transaction(async (tx) => {
      const newMin = await tx.materialIssueNotice.create({
        data: {
          minNumber: data.minNumber,
          linkType: data.linkType,
          linkId: data.linkId,
          requestedBy: data.requestedBy,
          remarks: data.remarks,
          items: {
            create: data.items.map(item => ({
              itemId: item.itemId,
              qty: item.quantity,
              batchNumber: item.batchNumber
            }))
          }
        }
      })

      for (const item of data.items) {
        // Find the batch
        const batch = await tx.stockBatch.findUnique({
          where: {
            itemMasterId_batchNumber: {
              itemMasterId: item.itemId,
              batchNumber: item.batchNumber
            }
          }
        })

        if (!batch || batch.quantityRemaining < item.quantity) {
          throw new Error(`Insufficient stock in batch ${item.batchNumber} for item ${item.itemId}`)
        }

        // Deduct from Batch
        await tx.stockBatch.update({
          where: { id: batch.id },
          data: { quantityRemaining: { decrement: item.quantity } }
        })

        // Record Movement
        await tx.stockMovement.create({
          data: {
            itemMasterId: item.itemId,
            batchId: batch.id,
            type: "MIN",
            quantity: item.quantity,
            referenceId: data.minNumber,
            linkType: data.linkType,
            linkId: data.linkId,
            date: new Date()
          }
        })
      }

      return newMin
    })

    revalidatePath("/dashboard/stock")
    return { success: true, min }
  } catch (error: any) {
    console.error("MIN Processing Error:", error)
    return { success: false, error: error.message }
  }
}

export async function processAdjustment(data: {
  adjNumber: string
  remarks: string
  issuedBy: string
  items: {
    itemId: string
    batchNumber?: string
    quantity: number // can be negative
  }[]
}) {
  try {
    // Validate quantities to prevent NaN/Infinity
    for (const item of data.items) {
      if (!Number.isFinite(item.quantity)) {
        throw new Error(`Invalid quantity for item ${item.itemId}`)
      }
    }

    const adj = await prisma.$transaction(async (tx) => {
      const newAdj = await tx.stockAdjustment.create({
        data: {
          adjNumber: data.adjNumber,
          remarks: data.remarks,
          issuedBy: data.issuedBy,
          items: {
            create: data.items.map(item => ({
              itemId: item.itemId,
              qty: item.quantity,
              batchNumber: item.batchNumber
            }))
          }
        }
      })

      for (const item of data.items) {
        let batchId = null

        if (item.batchNumber) {
          const batch = await tx.stockBatch.upsert({
            where: {
              itemMasterId_batchNumber: {
                itemMasterId: item.itemId,
                batchNumber: item.batchNumber
              }
            },
            create: {
              itemMasterId: item.itemId,
              batchNumber: item.batchNumber,
              quantityReceived: Math.max(0, item.quantity),
              quantityRemaining: item.quantity
            },
            update: {
              quantityRemaining: { increment: item.quantity }
            }
          })
          batchId = batch.id
        }

        await tx.stockMovement.create({
          data: {
            itemMasterId: item.itemId,
            batchId,
            type: "ADJUSTMENT",
            quantity: item.quantity, // Storing as signed for adjustments
            referenceId: data.adjNumber,
            remarks: data.remarks,
            date: new Date()
          }
        })
      }

      return newAdj
    })

    revalidatePath("/dashboard/stock")
    return { success: true, adj }
  } catch (error: any) {
    console.error("Adjustment Error Detail:", error)
    return { success: false, error: error.message || "An unexpected error occurred during adjustment" }
  }
}

export async function getItemTraceability(itemId: string) {
  try {
    const [item, batches, movements] = await Promise.all([
      prisma.itemMaster.findUnique({ where: { id: itemId } }),
      prisma.stockBatch.findMany({ 
        where: { itemMasterId: itemId },
        orderBy: { receivedAt: 'desc' }
      }),
      prisma.stockMovement.findMany({
        where: { itemMasterId: itemId },
        orderBy: { date: 'desc' },
        include: { batch: true }
      })
    ])

    return { item, batches, movements }
  } catch (error) {
    console.error("Traceability Error:", error)
    return null
  }
}

export async function registerNewItem(data: {
  itemCode: string
  description: string
  unit: string
  family: string
}) {
  try {
    const item = await prisma.itemMaster.create({
      data: {
        itemCode: data.itemCode,
        description: data.description,
        unit: data.unit,
        family: data.family
      }
    })
    revalidatePath("/dashboard/stock")
    return { success: true, item }
  } catch (error: any) {
    console.error("SKU Registration Error:", error)
    return { success: false, error: error.message }
  }
}
