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

    // 2. Fetch Job Order Details to generate Invoice
    const jobOrder = await tx.jobOrder.findUnique({
      where: { id: jobOrderId },
      include: {
        items: { include: { itemMaster: true, deliveryItems: true } },
        quotation: {
          include: {
            enquiry: {
              include: { client: true }
            }
          }
        }
      }
    })

    if (jobOrder) {
      // 3. Prepare Invoice Items
      const invoiceItems = data.items.map(deliveryItem => {
        const joItem = jobOrder.items.find(i => i.id === deliveryItem.jobOrderItemId)
        const unitPrice = joItem?.unitPrice || 0
        const total = unitPrice * deliveryItem.qtyDelivered
        return {
          jobOrderItemId: deliveryItem.jobOrderItemId,
          description: joItem?.itemMaster?.description || "Unknown Item",
          unit: joItem?.itemMaster?.unit || "PCS",
          unitPrice,
          quantity: deliveryItem.qtyDelivered,
          total
        }
      })

      const subtotal = invoiceItems.reduce((acc, item) => acc + item.total, 0)
      const vatAmount = subtotal * 0.05
      const totalAmount = subtotal + vatAmount

      // Generate Invoice Number safely
      const yearStr = new Date().getFullYear().toString().slice(-2)
      const existingInvoices = await tx.invoice.findMany({
        where: {
          type: "TAX",
          invoiceNumber: { startsWith: `JSF-TINV-${yearStr}-` }
        },
        select: { invoiceNumber: true }
      })
      
      let maxSeq = 0
      existingInvoices.forEach(inv => {
        const parts = inv.invoiceNumber.split('-')
        if (parts.length >= 4) {
          const num = parseInt(parts[3], 10)
          if (!isNaN(num)) maxSeq = Math.max(maxSeq, num)
        }
      })
      
      const sequence = (maxSeq + 1).toString().padStart(2, '0')
      const invoiceNumber = `JSF-TINV-${yearStr}-${sequence}`

      const client = jobOrder.quotation?.enquiry?.client

      // 4. Create the Invoice
      await tx.invoice.create({
        data: {
          invoiceNumber,
          jobOrderId,
          deliveryOrderId: doHeader.id,
          type: "TAX",
          amount: totalAmount,
          vatAmount,
          status: "DRAFT",
          issuedAt: new Date(),
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days default
          remarks: "- CDC (100 % payment by cheque on delivery).",
          clientName: client?.name,
          clientTrn: client?.trn,
          clientAddress: client?.address,
          clientEmail: client?.email,
          clientPhone: client?.phone,
          lpoNumber: jobOrder.clientPurchaseOrder,
          items: {
            create: invoiceItems
          }
        }
      })

      // 5. Update Job Order Status
      let totalRequired = 0
      let totalDelivered = 0
      
      jobOrder.items.forEach(item => {
        totalRequired += item.quantity
        const deliveredForThisItem = item.deliveryItems.reduce((sum, di) => sum + di.qtyDelivered, 0)
        totalDelivered += deliveredForThisItem
      })

      let newStatus = jobOrder.status
      if (totalDelivered >= totalRequired && totalRequired > 0) {
        newStatus = "DELIVERED"
      } else if (totalDelivered > 0) {
        newStatus = "PARTIAL DELIVERY"
      }

      if (newStatus !== jobOrder.status) {
        await tx.jobOrder.update({
          where: { id: jobOrderId },
          data: { status: newStatus }
        })
      }
    }

    return doHeader
  })

  revalidatePath(`/dashboard/job-orders/${jobOrderId}`)
  revalidatePath("/dashboard/delivery-orders")
  return result
}

export async function getNextDONumber() {
  const yearStr = new Date().getFullYear().toString().slice(-2)
  const existingDOs = await prisma.deliveryOrder.findMany({
    where: { doNumber: { startsWith: `JSF-DO-${yearStr}-` } },
    select: { doNumber: true }
  })

  let maxSeq = 0
  existingDOs.forEach(doRecord => {
    // JSF-DO-25-05 REVO -> 05
    const parts = doRecord.doNumber.split('-')
    if (parts.length >= 4) {
      const numPart = parts[3].split(' ')[0]
      const num = parseInt(numPart, 10)
      if (!isNaN(num)) maxSeq = Math.max(maxSeq, num)
    }
  })

  const nextNum = maxSeq + 1
  return `JSF-DO-${yearStr}-${nextNum.toString().padStart(2, '0')} REVO`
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
            include: { itemMaster: true, deliveryItems: true }
          }
        }
      }
    }
  })
}

export async function signDeliveryOrder(id: string, data: { authorizedByName: string; authorizedBySignature: string }) {
  try {
    const updated = await prisma.deliveryOrder.update({
      where: { id },
      data: {
        authorizedByName: data.authorizedByName,
        authorizedBySignature: data.authorizedBySignature,
        status: "ISSUED"
      }
    })
    revalidatePath("/dashboard/delivery-orders")
    revalidatePath(`/dashboard/delivery-orders/${id}`)
    return { success: true, deliveryOrder: updated }
  } catch (error: any) {
    console.error("Failed to sign DO:", error)
    return { success: false, error: error.message }
  }
}

export async function reviseDeliveryOrder(id: string) {
  try {
    const doRecord = await prisma.deliveryOrder.findUnique({ where: { id } })
    if (!doRecord) throw new Error("DO not found")

    const updated = await prisma.deliveryOrder.update({
      where: { id },
      data: {
        revision: { increment: 1 },
        status: "DRAFT",
        authorizedByName: null,
        authorizedBySignature: null,
      }
    })
    revalidatePath("/dashboard/delivery-orders")
    revalidatePath(`/dashboard/delivery-orders/${id}`)
    return { success: true, deliveryOrder: updated }
  } catch (error: any) {
    console.error("Failed to revise DO:", error)
    return { success: false, error: error.message }
  }
}
