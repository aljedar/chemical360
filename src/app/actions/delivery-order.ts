"use server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function createDeliveryOrder(jobOrderId: string, data: {
  doNumber: string,
  date: Date,
  remarks?: string,
  authorizedByName?: string,
  authorizedBySignature?: string,
  items: { jobOrderItemId: string, qtyDelivered: number }[]
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  let result;
  let retries = 3;
  let currentDoNumber = data.doNumber;

  while (retries > 0) {
    try {
      result = await prisma.$transaction(async (tx) => {
        // 1. Create the DO header
        const doHeader = await tx.deliveryOrder.create({
          data: {
            doNumber: currentDoNumber,
            jobOrderId,
            date: data.date,
            remarks: data.remarks,
            authorizedByName: data.authorizedByName,
            authorizedBySignature: data.authorizedBySignature,
            status: data.authorizedBySignature ? "ISSUED" : "DRAFT",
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

        let invoiceAmount = 0;
        if (jobOrder) {
          data.items.forEach(reqItem => {
            const joItem = jobOrder.items.find(i => i.id === reqItem.jobOrderItemId)
            if (joItem && joItem.unitPrice) {
               invoiceAmount += joItem.unitPrice * reqItem.qtyDelivered
            }
          })
        }

        return { doHeader, invoiceAmount }
      })
      break; // Success, exit retry loop
    } catch (error: any) {
      if (error.code === 'P2002' && error.meta?.target?.includes('doNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique DO Number after multiple attempts. Please try again.");
        currentDoNumber = await getNextDONumber(); // Auto-fetch next and retry
      } else {
        throw error; // Other errors should bubble up
      }
    }
  }

  if (result?.invoiceAmount && result.invoiceAmount > 0) {
    try {
      const { createTaxInvoiceFromDO } = await import("@/app/actions/invoice")
      await createTaxInvoiceFromDO(result.doHeader.id, jobOrderId, result.invoiceAmount, "Auto-generated from Delivery Order.")
    } catch (e) {
      console.error("Failed to auto-generate invoice:", e)
      // We don't fail the DO creation if the invoice fails, but it'll be logged.
    }
  }

  revalidatePath(`/dashboard/job-orders/${jobOrderId}`)
  revalidatePath("/dashboard/delivery-orders")
  revalidatePath("/dashboard/invoices")
  return result?.doHeader
}

export async function getNextDONumber() {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const yearStr = new Date().getFullYear().toString().slice(-2)
  const existingDOs = await prisma.deliveryOrder.findMany({
    where: { doNumber: { startsWith: `JSF-DO-${yearStr}-` } },
    select: { doNumber: true }
  })

  let maxSeq = 0
  existingDOs.forEach(doRecord => {
    // JSF-DO-25-05 REV0 -> 05
    const parts = doRecord.doNumber.split('-')
    if (parts.length >= 4) {
      const numPart = parts[3].split(' ')[0]
      const num = parseInt(numPart, 10)
      if (!isNaN(num)) maxSeq = Math.max(maxSeq, num)
    }
  })

  const nextNum = maxSeq + 1
  return `JSF-DO-${yearStr}-${nextNum.toString().padStart(2, '0')} REV0`
}

export async function getDeliveryOrder(id: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  return await prisma.deliveryOrder.findUnique({
    where: { id },
    include: {
      invoices: true,
      jobOrder: {
        include: {
          client: true,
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
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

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

export async function reviseDeliveryOrder(id: string, newItems?: { jobOrderItemId: string, qtyDelivered: number }[], updates?: { date?: Date, remarks?: string, authorizedByName?: string, authorizedBySignature?: string }) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  try {
    const doRecord = await prisma.deliveryOrder.findUnique({ 
      where: { id },
      include: { items: true }
    })
    if (!doRecord) throw new Error("DO not found")

    const isInPlace = doRecord.status === "DRAFT" || doRecord.status === "NOT SIGNED"

    const newRevisionNumber = isInPlace ? doRecord.revision : doRecord.revision + 1
    const baseDoNumber = doRecord.doNumber.split(' REV')[0]
    const newDoNumber = isInPlace 
      ? doRecord.doNumber 
      : `${baseDoNumber} REV${newRevisionNumber}`

    const itemsToCreate = newItems && newItems.length > 0 
      ? newItems 
      : doRecord.items.map(item => ({
          jobOrderItemId: item.jobOrderItemId,
          qtyDelivered: item.qtyDelivered
        }))

    const newDO = await prisma.$transaction(async (tx) => {
      let resultDO;
      if (isInPlace) {
        resultDO = await tx.deliveryOrder.update({
          where: { id },
          data: {
            date: updates?.date,
            remarks: updates?.remarks,
            authorizedByName: updates?.authorizedByName,
            authorizedBySignature: updates?.authorizedBySignature,
            status: updates?.authorizedBySignature ? "ISSUED" : "DRAFT"
          }
        })
        // Replace items
        await tx.deliveryOrderItem.deleteMany({ where: { deliveryOrderId: id } })
        if (itemsToCreate.length > 0) {
          await tx.deliveryOrderItem.createMany({
            data: itemsToCreate.map(i => ({
              deliveryOrderId: id,
              jobOrderItemId: i.jobOrderItemId,
              qtyDelivered: i.qtyDelivered
            }))
          })
        }
      } else {
        // Create new revision
        resultDO = await tx.deliveryOrder.create({
          data: {
            doNumber: newDoNumber,
            revision: newRevisionNumber,
            jobOrderId: doRecord.jobOrderId,
            date: updates?.date ?? doRecord.date,
            remarks: updates?.remarks !== undefined ? updates.remarks : doRecord.remarks,
            authorizedByName: null,
            authorizedBySignature: null,
            status: "DRAFT", // New revision starts as DRAFT with cleared signature
            items: {
              create: itemsToCreate
            }
          }
        })

        // Mark old DO as REVISED
        await tx.deliveryOrder.update({
          where: { id },
          data: { status: "REVISED" }
        })
      }

      // Recalculate Job Order Status
      const jobOrder = await tx.jobOrder.findUnique({
        where: { id: doRecord.jobOrderId },
        include: {
          items: { include: { deliveryItems: true } }
        }
      })

      if (jobOrder) {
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
        } else {
          newStatus = "APPROVED" // if everything was deleted
        }

        if (newStatus !== jobOrder.status) {
          await tx.jobOrder.update({
            where: { id: jobOrder.id },
            data: { status: newStatus }
          })
        }
      }

      return resultDO
    })

    revalidatePath("/dashboard/delivery-orders")
    revalidatePath(`/dashboard/delivery-orders/${id}`)
    revalidatePath(`/dashboard/job-orders/${doRecord.jobOrderId}`)
    return { success: true, newDeliveryOrderId: newDO.id }
  } catch (error: any) {
    console.error("Failed to revise DO:", error)
    return { success: false, error: error.message }
  }
}
