"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getInventoryRegistry() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const items = await prisma.itemMaster.findMany({
      where: { isDeleted: false },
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
  receivedBy: string
  notes?: string
  items: {
    poItemId: string
    itemId: string
    qtyReceived: number
    batchNumber: string
    addToStock: boolean
  }[]
}) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const grn = await prisma.$transaction(async (tx) => {
      const newGrn = await tx.goodsReceiptNotice.create({
        data: {
          grnNumber: data.grnNumber,
          poId: data.poId,
          invoiceNumber: data.invoiceNumber,
          receivedBy: data.receivedBy,
          notes: data.notes,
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
          // Create or Update Batch if valid itemId exists
          if (item.itemId) {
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
                linkType: "STOCK",
                date: new Date()
              }
            })
          }
        }

        // Update PO Item received qty
        await tx.purchaseOrderItem.update({
          where: { id: item.poItemId },
          data: { receivedQty: { increment: item.qtyReceived } }
        })
      }

      // Re-evaluate PO delivery status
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

    revalidatePath("/dashboard/stock")
    revalidatePath("/dashboard/procurement")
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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

    // Calculate total cost for the Material Issue Notice
    let totalCost = 0;
    try {
      for (const item of data.items) {
        // Find latest PO price for estimate
        const lastPoItem = await prisma.purchaseOrderItem.findFirst({
          where: { itemMasterId: item.itemId },
          orderBy: { id: 'desc' }
        });
        const unitCost = lastPoItem?.unitCost || 100; // Default fallback estimate
        totalCost += (unitCost * item.quantity);
      }

      if (totalCost > 0) {
        const { generateInventoryJournalEntry } = await import("@/app/actions/accounting");
        await generateInventoryJournalEntry(data.minNumber, totalCost);
      }
    } catch (err) {
      console.error("Failed to generate inventory JE:", err);
    }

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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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

export async function getMaterialIntelligence(itemId: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const item = await prisma.itemMaster.findUnique({
      where: { id: itemId },
      include: {
        purchaseOrderItems: {
          include: {
            purchaseOrder: {
              include: {
                supplier: true
              }
            }
          }
        },
        stockMovements: {
          include: {
            batch: true
          },
          orderBy: { date: 'desc' }
        },
        stockBatches: true,
        minItems: {
          include: {
            min: true
          }
        },
        adjustmentItems: {
          include: {
            adjustment: true
          }
        }
      }
    })

    if (!item) return null

    // 1. Aggregate Purchase Stats
    const poItems = item.purchaseOrderItems || []
    const prices = poItems.map(pi => pi.unitCost).filter(p => p > 0)
    
    const purchaseStats = {
      avgPrice: prices.length > 0 ? (prices.reduce((a, b) => a + b, 0) / prices.length) : 0,
      minPrice: prices.length > 0 ? Math.min(...prices) : 0,
      maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
      totalQtyProcured: poItems.reduce((a, b) => a + b.qty, 0),
      totalSpent: poItems.reduce((a, b) => a + b.totalValue, 0),
      poCount: poItems.length,
      lastPrice: poItems.length > 0 ? poItems[poItems.length - 1].unitCost : 0
    }

    // 2. Supplier Network Analysis
    const supplierMap = new Map()
    poItems.forEach(pi => {
      const s = pi.purchaseOrder.supplier
      if (!s) return
      
      const existing = supplierMap.get(s.id) || {
        id: s.id,
        name: s.name,
        code: s.supplierCode,
        totalQty: 0,
        totalSpent: 0,
        poCount: 0,
        bestPrice: Infinity,
        lastDate: new Date(0)
      }

      existing.totalQty += pi.qty
      existing.totalSpent += pi.totalValue
      existing.poCount += 1
      existing.bestPrice = Math.min(existing.bestPrice, pi.unitCost)
      const poDate = new Date(pi.purchaseOrder.createdAt)
      if (poDate > existing.lastDate) {
        existing.lastDate = poDate
      }

      supplierMap.set(s.id, existing)
    })

    const supplierNetwork = Array.from(supplierMap.values()).map(s => ({
      ...s,
      avgPrice: s.totalSpent / s.totalQty
    })).sort((a, b) => a.bestPrice - b.bestPrice)

    // 3. Unified Transaction History
    const history: any[] = []

    // Add POs
    poItems.forEach(pi => {
      history.push({
        date: pi.purchaseOrder.createdAt,
        type: 'PO_ISSUED',
        ref: pi.purchaseOrder.poNumber,
        id: pi.purchaseOrder.id, // PO ID for linking
        qty: pi.qty,
        price: pi.unitCost,
        entity: pi.purchaseOrder.supplier?.name || 'Unknown Supplier',
        remarks: pi.remarks
      })
    })

    // Fetch Doc IDs for movements
    const grnRefs = item.stockMovements.filter(m => m.type === 'GRN').map(m => m.referenceId).filter(Boolean) as string[]
    const minRefs = item.stockMovements.filter(m => m.type === 'MIN').map(m => m.referenceId).filter(Boolean) as string[]
    const adjRefs = item.stockMovements.filter(m => m.type === 'ADJUSTMENT').map(m => m.referenceId).filter(Boolean) as string[]

    const [grns, mins, adjs] = await Promise.all([
      prisma.goodsReceiptNotice.findMany({ 
        where: { grnNumber: { in: grnRefs } }, 
        select: { id: true, grnNumber: true, purchaseOrder: { select: { supplier: { select: { name: true } } } } } 
      }),
      prisma.materialIssueNotice.findMany({ 
        where: { minNumber: { in: minRefs } }, 
        select: { id: true, minNumber: true, linkType: true, linkId: true } 
      }),
      prisma.stockAdjustment.findMany({ 
        where: { adjNumber: { in: adjRefs } }, 
        select: { id: true, adjNumber: true } 
      })
    ])

    const docIdMap = new Map()
    const supplierJobMap = new Map()
    grns.forEach(g => {
      docIdMap.set(g.grnNumber, g.id)
      supplierJobMap.set(g.grnNumber, g.purchaseOrder?.supplier?.name || "Unknown Supplier")
    })
    mins.forEach(m => {
      docIdMap.set(m.minNumber, m.id)
      supplierJobMap.set(m.minNumber, m.linkId ? `JO/${m.linkId}` : (m.linkType || "N/A"))
    })
    adjs.forEach(a => docIdMap.set(a.adjNumber, a.id))

    // Add Movements (GRN, MIN, ADJUSTMENT)
    item.stockMovements.forEach(m => {
      history.push({
        date: m.date,
        type: m.type,
        ref: m.referenceId,
        docId: docIdMap.get(m.referenceId), // Linkable Document ID
        supplierJob: supplierJobMap.get(m.referenceId) || "-",
        qty: m.quantity,
        batch: m.batch?.batchNumber,
        remarks: m.remarks
      })
    })

    // Sort history by date descending
    history.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return {
      item: {
        id: item.id,
        code: item.itemCode,
        description: item.description,
        unit: item.unit,
        family: item.family
      },
      purchaseStats,
      supplierNetwork,
      history
    }
  } catch (error) {
    console.error("Material Intelligence Error:", error)
    return null
  }
}
