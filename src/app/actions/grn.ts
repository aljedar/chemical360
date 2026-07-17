"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import crypto from "node:crypto"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getActivePurchaseOrders() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const grn = await prisma.$transaction(async (tx) => {
      // 1. Generate GRN Number
      const latestGRN = await tx.goodsReceiptNotice.findFirst({
        orderBy: { receivedAt: 'desc' },
        select: { grnNumber: true }
      })
      
      let nextSeq = 1
      if (latestGRN && latestGRN.grnNumber && latestGRN.grnNumber.startsWith("JSF/GRN/")) {
        const parts = latestGRN.grnNumber.split("/")
        const lastNum = parseInt(parts[parts.length - 1], 10)
        if (!isNaN(lastNum)) {
          nextSeq = lastNum + 1
        }
      }
      
      let grnNumber = `JSF/GRN/${nextSeq.toString().padStart(2, '0')}`
      let existing = await tx.goodsReceiptNotice.findUnique({ where: { grnNumber } })
      while (existing) {
        nextSeq++
        grnNumber = `JSF/GRN/${nextSeq.toString().padStart(2, '0')}`
        existing = await tx.goodsReceiptNotice.findUnique({ where: { grnNumber } })
      }

      // 2. Create Goods Receipt Notice
      const newGrn = await tx.goodsReceiptNotice.create({
        data: {
          grnNumber,
          poId: data.poId,
          invoiceNumber: data.invoiceNumber,
          receivedBy: data.receivedBy || 'System Admin',
          notes: data.notes || null,
          items: {
            create: data.items
              .filter(item => item.qtyReceived > 0)
              .map(item => ({
                poItemId: item.poItemId,
                qtyReceived: item.qtyReceived,
                batchId: "DEFAULT",
                addedToStock: true
              }))
          }
        },
        include: { items: true }
      })

      // 3. Process Items for Stock and PO updates
      for (const item of data.items) {
        if (item.qtyReceived <= 0) continue

        const poItem = await tx.purchaseOrderItem.findUnique({
          where: { id: item.poItemId }
        })

        if (poItem) {
          // Update PO Item received qty
          await tx.purchaseOrderItem.update({
            where: { id: item.poItemId },
            data: { receivedQty: { increment: item.qtyReceived } }
          })

          // Update Stock if linked to ItemMaster
          if (poItem.itemMasterId) {
            const batchId = "DEFAULT"
            
            const batch = await tx.stockBatch.upsert({
              where: {
                itemMasterId_batchNumber: {
                  itemMasterId: poItem.itemMasterId,
                  batchNumber: batchId
                }
              },
              create: {
                itemMasterId: poItem.itemMasterId,
                batchNumber: batchId,
                quantityReceived: item.qtyReceived,
                quantityRemaining: item.qtyReceived
              },
              update: {
                quantityReceived: { increment: item.qtyReceived },
                quantityRemaining: { increment: item.qtyReceived }
              }
            })

            await tx.stockMovement.create({
              data: {
                itemMasterId: poItem.itemMasterId,
                batchId: batch.id,
                type: "GRN",
                quantity: item.qtyReceived,
                referenceId: grnNumber,
                linkType: "STOCK",
                date: new Date()
              }
            })
          }
        }
      }

      // 4. Update PO delivery status
      const po = await tx.purchaseOrder.findUnique({
        where: { id: data.poId },
        include: { items: true }
      })

      if (po && po.items.length > 0) {
        let allDelivered = true
        let anyReceived = false

        for (const pi of po.items) {
          if (pi.receivedQty >= pi.qty) {
            anyReceived = true
          } else if (pi.receivedQty > 0) {
            anyReceived = true
            allDelivered = false
          } else {
            allDelivered = false
          }
        }

        const newDeliveryStatus = allDelivered ? "DELIVERED" : (anyReceived ? "PARTIAL_DELIVERY" : "PENDING")
        
        if (po.deliveryStatus !== newDeliveryStatus) {
          await tx.purchaseOrder.update({
            where: { id: data.poId },
            data: { deliveryStatus: newDeliveryStatus }
          })
        }
      }

      return newGrn
    })

    revalidatePath("/dashboard/procurement")
    revalidatePath("/dashboard/stock")
    
    return { success: true, grnNumber: grn.grnNumber, grnId: grn.id }
  } catch (error: any) {
    console.error("GRN Processing Error:", error)
    return { success: false, error: error.message }
  }
}

export async function getGRNDetails(grnId: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
