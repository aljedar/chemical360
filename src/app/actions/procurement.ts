"use server"
import { evaluateDocumentRevisionState } from "@/lib/revision-governance"

import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { getNextSequenceValue } from "@/lib/sequences"
import crypto from "node:crypto"

import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { sendEmail, emailTemplates } from "@/lib/mail"

export async function createPurchaseOrder(data: {
  supplierId: string
  jobOrderId?: string
  type?: string
  date?: string
  currency?: string
  exchangeRate?: number
  vatRate?: number
  items: { 
    id?: string,
    description: string, 
    qty: number, 
    unitCost: number, 
    unit: string,
    itemMasterId?: string 
  }[]
  paymentTerms?: string
  deliveryTerms?: string
  leadTime?: string
  generalRemarks?: string
  authorizedBy?: string
  authorizedBySignature?: string
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    return { success: false, message: "Only Administrators can create Purchase Orders" }
  }
  try {
    if (data.items.some(i => Number(i.qty) <= 0 || Number(i.unitCost) < 0)) {
      return { success: false, message: "Item quantities and costs must be strictly positive." }
    }

    const subtotal = data.items.reduce((acc, item) => acc + (Number(item.qty) * Number(item.unitCost)), 0)
    const vatRate = data.vatRate !== undefined ? data.vatRate : 5.0
    const totalCost = subtotal * (1 + vatRate / 100)
    
    if (isNaN(totalCost)) {
      return { success: false, message: "Invalid calculation: check quantities and costs" }
    }

    return await prisma.$transaction(async (tx) => {
      const poNumber = await getNextSequenceValue("PURCHASE_ORDER")

      const po = await tx.purchaseOrder.create({
        data: {
          poNumber,
          revision: 0,
          supplierId: data.supplierId,
          jobOrderId: data.jobOrderId || null,
          type: data.type || "JOB_ORDER",
          controlStatus: 'DRAFT',
          deliveryStatus: 'PENDING',
          totalCost,
          currency: data.currency || "AED",
          exchangeRate: data.exchangeRate || 1.0,
          vatRate: vatRate,
          paymentTerms: data.paymentTerms || null,
          deliveryTerms: data.deliveryTerms || null,
          leadTime: data.leadTime || null,
          generalRemarks: data.generalRemarks || null,
          authorizedBy: data.authorizedBy || null,
          authorizedBySignature: data.authorizedBySignature || null,
          items: {
            create: data.items.map(item => ({
              itemMasterId: item.itemMasterId || null,
              description: item.description,
              unit: item.unit,
              qty: item.qty,
              unitCost: item.unitCost,
              totalValue: Number(item.qty) * Number(item.unitCost),
              receivedQty: 0
            }))
          }
        }
      })

      // Update ItemMaster totalCost (Avg Purchase Cost)
      for (const item of data.items) {
        if (item.itemMasterId) {
          const allItems = await tx.purchaseOrderItem.findMany({
            where: { itemMasterId: item.itemMasterId },
            select: { unitCost: true }
          })
          if (allItems.length > 0) {
            const sum = allItems.reduce((acc, curr) => acc + curr.unitCost, 0)
            const avg = sum / allItems.length
            await tx.itemMaster.update({
              where: { id: item.itemMasterId },
              data: { totalCost: avg }
            })
          }
        }
      }

      await tx.auditLog.create({
        data: {
          entityType: "PURCHASE_ORDER",
          entityId: po.id,
          action: "CREATE",
          newState: "SENT_FOR_APPROVAL",
          userId: session?.user?.id,
          userName: session?.user?.name,
          comments: `Created Purchase Order ${poNumber} for supplier ${data.supplierId}`
        }
      })

      return { success: true, id: po.id }
    })
  } catch (error) {
    console.error("Failed to create PO:", error)
    return { success: false, message: error instanceof Error ? error.message : "Failed to create purchase order" }
  } finally {
    revalidatePath("/dashboard/procurement")
  }
}

export async function updatePOStatusRaw(id: string, status: string, reason?: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth || (sessionAuth.user as any).role !== "ADMIN") throw new Error("Unauthorized: Admin privileges required");

  // Determine if we are updating controlStatus or deliveryStatus
  const controlStatuses = ["DRAFT", "SENT_FOR_APPROVAL", "APPROVED", "REJECTED", "TO_BE_MODIFIED"]
  const deliveryStatuses = ["PENDING", "IN_PROGRESS", "PARTIAL_DELIVERY", "DELIVERED", "ON_HOLD", "CANCELLED"]

  if (controlStatuses.includes(status)) {
    const dataToUpdate: any = { controlStatus: status as any, updatedAt: new Date() }
    if (status === "REJECTED" && reason) {
      dataToUpdate.generalRemarks = `REJECTION REASON: ${reason}`
    }
    const previous = await prisma.purchaseOrder.findUnique({ where: { id }, select: { controlStatus: true }})
    await prisma.purchaseOrder.update({
      where: { id },
      data: dataToUpdate
    })
    const session: any = await getServerSession(authOptions)
    await prisma.auditLog.create({
      data: {
        entityType: "PURCHASE_ORDER",
        entityId: id,
        action: "STATUS_CHANGE",
        previousState: previous?.controlStatus || null,
        newState: status,
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: reason ? `Status updated to ${status}. Reason: ${reason}` : `Status updated to ${status}`
      }
    })
  } else if (deliveryStatuses.includes(status)) {
    const previous = await prisma.purchaseOrder.findUnique({ where: { id }, select: { deliveryStatus: true }})
    await prisma.purchaseOrder.update({
      where: { id },
      data: { deliveryStatus: status as any, updatedAt: new Date() }
    })
    
    const session: any = await getServerSession(authOptions)
    await prisma.auditLog.create({
      data: {
        entityType: "PURCHASE_ORDER",
        entityId: id,
        action: "DELIVERY_STATUS_CHANGE",
        previousState: previous?.deliveryStatus || null,
        newState: status,
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: `Delivery status updated to ${status}`
      }
    })
    
    // Logic: The UI should trigger Stock Receipt and Create GRN through the inventory processGRN method.
    // We only update the raw status here if forced by an admin, but we DO NOT auto-generate a partial/incorrect GRN.
  }

  revalidatePath(`/dashboard/procurement/${id}`)
  revalidatePath("/dashboard/procurement")
  revalidatePath("/dashboard/stock")
  return { success: true }
}

export async function handlePOUpdateAction(poId: string, status: string, reason?: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    return { success: false, message: "Only Administrators can modify Purchase Order statuses" }
  }
  try {
    const result = await updatePOStatusRaw(poId, status, reason)
    return result
  } catch (error) {
    console.error("Action error:", error)
    return { success: false, message: error instanceof Error ? error.message : "Action failed" }
  }
}

export async function deletePurchaseOrderRaw(id: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    return { success: false, message: "Only Administrators can delete Purchase Orders" }
  }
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
  date?: string
  items: { 
    id?: string,
    description: string, 
    qty: number, 
    unitCost: number, 
    unit: string,
    itemMasterId?: string 
  }[]
  paymentTerms?: string
  deliveryTerms?: string
  leadTime?: string
  generalRemarks?: string
  authorizedBy?: string
  authorizedBySignature?: string
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    return { success: false, message: "Only Administrators can edit Purchase Orders" }
  }
  console.log("Updating PO:", id, "with data:", JSON.stringify(data, null, 2))
  try {
    if (data.items.some(i => Number(i.qty) <= 0 || Number(i.unitCost) < 0)) {
      return { success: false, message: "Item quantities and costs must be strictly positive." }
    }

    const subtotal = data.items.reduce((acc, item) => acc + (Number(item.qty) * Number(item.unitCost)), 0)
    const totalCost = subtotal * 1.05

    if (isNaN(totalCost)) {
      return { success: false, message: "Invalid calculation: check quantities and costs" }
    }

    return await prisma.$transaction(async (tx) => {
      const existingPO = await tx.purchaseOrder.findUnique({ where: { id } });
      const gov = evaluateDocumentRevisionState({
        controlStatus: existingPO?.controlStatus,
        revision: existingPO?.revision,
        authorizedBy: existingPO?.authorizedBy,
        authorizedBySignature: existingPO?.authorizedBySignature,
        approvedBy: existingPO?.approvedBy,
        approvedBySignature: existingPO?.approvedBySignature,
        deliveryStatus: existingPO?.deliveryStatus
      });
      
      let newRevision = gov.nextRevision;
      let newControlStatus = gov.isApprovedOrIssued ? 'DRAFT' : (existingPO?.controlStatus || 'DRAFT');
      let authBy = gov.isApprovedOrIssued ? null : (data.authorizedBy !== undefined ? data.authorizedBy : (existingPO?.authorizedBy || null));
      let authSig = gov.isApprovedOrIssued ? null : (data.authorizedBySignature !== undefined ? data.authorizedBySignature : (existingPO?.authorizedBySignature || null));
      let appBy = gov.isApprovedOrIssued ? null : (existingPO?.approvedBy || null);
      let appSig = gov.isApprovedOrIssued ? null : (existingPO?.approvedBySignature || null);

      // 1. Update PO core data (PRESERVES existing deliveryStatus)
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          ...(data.date ? { createdAt: new Date(data.date) } : {}),
          supplierId: data.supplierId,
          jobOrderId: data.jobOrderId || null,
          type: data.type || "JOB_ORDER",
          totalCost,
          controlStatus: newControlStatus as any,
          deliveryStatus: existingPO?.deliveryStatus || 'PENDING',
          paymentTerms: data.paymentTerms || null,
          leadTime: data.leadTime || null,
          generalRemarks: data.generalRemarks || null,
          authorizedBy: authBy,
          authorizedBySignature: authSig,
          approvedBy: appBy,
          approvedBySignature: appSig,
          revision: newRevision,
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

      await tx.auditLog.create({
        data: {
          entityType: "PURCHASE_ORDER",
          entityId: id,
          action: "UPDATE",
          newState: "SENT_FOR_APPROVAL",
          userId: session?.user?.id,
          userName: session?.user?.name,
          comments: `Purchase Order updated`
        }
      })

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
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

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
    
    const session: any = await getServerSession(authOptions)
    await prisma.auditLog.create({
      data: {
        entityType: "PURCHASE_ORDER",
        entityId: id,
        action: "APPROVE",
        newState: "APPROVED",
        userId: session?.user?.id,
        userName: session?.user?.name || name,
        comments: `Purchase Order approved by ${name}`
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
  itemMasterId: string
  material: string
  quantity: number
  referenceId?: string
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await prisma.stockMovement.create({
    data: {
      itemMasterId: data.itemMasterId,
      material: data.material,
      type: "MIN",
      quantity: data.quantity,
      referenceId: data.referenceId
    }
  })

  revalidatePath("/dashboard/stock")
  revalidatePath("/dashboard/job-orders")
  return { success: true }
}

export async function receiveStock(data: {
  itemMasterId: string
  material: string
  quantity: number
  referenceId?: string
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await prisma.stockMovement.create({
    data: {
      itemMasterId: data.itemMasterId,
      material: data.material,
      type: "GRN",
      quantity: data.quantity,
      referenceId: data.referenceId
    }
  })

  if (data.referenceId) {
    const session: any = await getServerSession(authOptions)
    await prisma.auditLog.create({
      data: {
        entityType: "PURCHASE_ORDER",
        entityId: data.referenceId,
        action: "RECEIVE_STOCK",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: `Received stock for item ${data.itemMasterId} (Qty: ${data.quantity})`
      }
    })
  }

  revalidatePath("/dashboard/stock")
  revalidatePath("/dashboard/procurement")
  return { success: true }
}

export async function getFullPurchaseOrder(id: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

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

export async function sendPOForApproval(id: string, name: string, signature: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  try {
    await prisma.purchaseOrder.update({
      where: { id },
      data: {
        controlStatus: "SENT_FOR_APPROVAL",
        authorizedBy: name,
        authorizedBySignature: signature,
        updatedAt: new Date()
      }
    })
    
    const session: any = await getServerSession(authOptions)
    
    // Find supplierId
    const po = await prisma.purchaseOrder.findUnique({ where: { id }, select: { supplierId: true } })
    
    await prisma.supplierAudit.create({
      data: {
        supplierId: po?.supplierId || "",
        action: "PO_SENT_FOR_APPROVAL",
        notes: "PO Sent for Approval by ",
        userId: session?.user?.id || "SYSTEM",
        userName: session?.user?.name || "System"
      }
    })

    revalidatePath("/dashboard/procurement/")
    revalidatePath("/dashboard/procurement")
    return { success: true }
  } catch (error) {
    console.error("Failed to send PO for approval:", error)
    return { success: false, message: "Failed to send for approval" }
  }
}

export async function sendPurchaseOrderToSupplier(poId: string, customCc?: string[]) {
  const sessionAuth = await getServerSession(authOptions)
  if (!sessionAuth) return { success: false, message: "Unauthorized" }

  const session: any = await getServerSession(authOptions)

  try {
    const po = await prisma.purchaseOrder.findUnique({
      where: { id: poId },
      include: {
        supplier: true,
        items: true
      }
    })

    if (!po) return { success: false, message: "Purchase Order not found" }

    const supplierEmail = po.supplier?.email
    const contactName = po.supplier?.name || "Supplier Contact"

    if (!supplierEmail) {
      return { success: false, message: "No registered supplier email address found." }
    }

    const template = emailTemplates.purchaseOrderToSupplier({
      contactName,
      poNumber: po.poNumber,
      revision: po.revision ?? 0
    })

    const finalCc = customCc && customCc.length > 0 ? customCc : template.defaultCc

    const mailRes = await sendEmail({
      to: supplierEmail,
      cc: finalCc,
      from: process.env.RESEND_FROM_EMAIL || 'Rockany Construction Chemicals <info@rockanyplus.com>',
      subject: template.subject,
      html: template.html,
    })

    if (!mailRes.success && !mailRes.mock) {
      return { success: false, message: "Failed to dispatch email to supplier." }
    }

    await prisma.purchaseOrder.update({
      where: { id: poId },
      data: {
        controlStatus: "SENT",
        updatedAt: new Date()
      }
    })

    await prisma.auditLog.create({
      data: {
        entityType: "PURCHASE_ORDER",
        entityId: poId,
        action: "SEND_TO_SUPPLIER",
        previousState: po.controlStatus,
        newState: "SENT",
        userId: session?.user?.id || "SYSTEM",
        userName: session?.user?.name || "System"
      }
    })

    revalidatePath(`/dashboard/procurement/${poId}`)
    revalidatePath(`/dashboard/procurement`)
    return { success: true }
  } catch (error: any) {
    console.error("Failed to send PO to supplier:", error)
    return { success: false, message: error.message || "Failed to send PO" }
  }
}
