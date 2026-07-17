"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { sendEmail, emailTemplates } from "@/lib/mail"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"

export async function updateJobOrderStatus(id: string, status: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const jobOrder = await prisma.jobOrder.update({
    where: { id },
    data: { status },
    include: {
      quotation: {
        include: { enquiry: { include: { client: { select: { name: true, clientCode: true, country: true, email: true } } } } }
      }
    }
  })

  if (status === "COMPLETED" && jobOrder.quotation?.enquiry?.client?.email) {
    const template = emailTemplates.jobCompleted(jobOrder.id)
    await sendEmail({
      to: jobOrder.quotation.enquiry.client.email,
      subject: template.subject,
      html: template.html
    })
  }

  revalidatePath(`/dashboard/job-orders/${id}`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}

export async function createJobOrder(data: {
  isInternal?: boolean
  quotationId?: string
  clientId?: string
  clientPurchaseOrder?: string
  assignedTo?: string
  assignedToId?: string
  startDate?: Date;
  dueDate?: Date;
  status: string;
  preparedBy?: string;
  preparedBySignature?: string;
  checkpoints?: string[];
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  let resolvedAssignedToName = data.assignedTo
  
  if (data.assignedToId) {
    const employee = await prisma.employee.findUnique({
      where: { id: data.assignedToId }
    })
    if (employee) {
      resolvedAssignedToName = employee.name
      
      // Perform leave conflict validation check
      if (data.startDate && data.dueDate) {
        const start = new Date(data.startDate)
        const due = new Date(data.dueDate)
        
        const overlappingLeave = await prisma.leaveRequest.findFirst({
          where: {
            employeeId: data.assignedToId,
            status: "APPROVED",
            OR: [
              {
                // Leave starts during job order
                startDate: { gte: start, lte: due }
              },
              {
                // Leave ends during job order
                endDate: { gte: start, lte: due }
              },
              {
                // Leave spans the entire job order
                startDate: { lte: start },
                endDate: { gte: due }
              }
            ]
          }
        })
        
        if (overlappingLeave) {
          throw new Error(`Scheduling Conflict: Selected personnel (${employee.name}) is on approved leave from ${new Date(overlappingLeave.startDate).toLocaleDateString()} to ${new Date(overlappingLeave.endDate).toLocaleDateString()}!`)
        }
      }
    }
  }

  let resolvedClientId = data.clientId
  let clientCode = "GEN"
  let finalPurchaseOrder = data.clientPurchaseOrder

  if (data.isInternal) {
    // Ensure JSF client exists
    let jsfClient = await prisma.client.findFirst({ where: { OR: [{ name: "JSF" }, { clientCode: "JSF" }] } })
    if (!jsfClient) {
      jsfClient = await prisma.client.create({
        data: {
          name: "JSF",
          clientCode: "JSF",
          country: "UAE",
          phone: "",
          email: "",
          address: ""
        }
      })
    }
    resolvedClientId = jsfClient.id
    clientCode = "JSF"
    // Generate internal reference replacing the client's PO
    const count = await prisma.jobOrder.count({ where: { clientId: jsfClient.id } })
    finalPurchaseOrder = `INT-REF-${new Date().getFullYear()}-${(count + 1).toString().padStart(3, '0')}`
  } else if (data.quotationId) {
    const q = await prisma.quotation.findUnique({ where: { id: data.quotationId }, include: { enquiry: { include: { client: true } } } })
    if (q) {
      resolvedClientId = q.enquiry.clientId
      if (q.enquiry.client.clientCode) clientCode = q.enquiry.client.clientCode
      if (!finalPurchaseOrder && q.clientPurchaseOrder) finalPurchaseOrder = q.clientPurchaseOrder
    }
  } else if (data.clientId) {
    const c = await prisma.client.findUnique({ where: { id: data.clientId } })
    if (c?.clientCode) clientCode = c.clientCode
  }

  let jobOrderNumber = ""
  let counter = 1
  if (resolvedClientId) {
    counter = (await prisma.jobOrder.count({ where: { OR: [{ clientId: resolvedClientId }, { quotation: { enquiry: { clientId: resolvedClientId } } }] } })) + 1
    jobOrderNumber = `JO/${clientCode}/${counter.toString().padStart(3, '0')}`
    
    // Ensure uniqueness
    let existing = await prisma.jobOrder.findUnique({ where: { jobOrderNumber } })
    while (existing) {
      counter++
      jobOrderNumber = `JO/${clientCode}/${counter.toString().padStart(3, '0')}`
      existing = await prisma.jobOrder.findUnique({ where: { jobOrderNumber } })
    }
  } else {
    counter = (await prisma.jobOrder.count()) + 1
    jobOrderNumber = `JO/GEN/${counter.toString().padStart(3, '0')}`
    
    // Ensure uniqueness
    let existing = await prisma.jobOrder.findUnique({ where: { jobOrderNumber } })
    while (existing) {
      counter++
      jobOrderNumber = `JO/GEN/${counter.toString().padStart(3, '0')}`
      existing = await prisma.jobOrder.findUnique({ where: { jobOrderNumber } })
    }
  }

  const jobOrder = await prisma.jobOrder.create({
    data: {
      jobOrderNumber,
      clientId: resolvedClientId,
      quotationId: data.quotationId,
      clientPurchaseOrder: finalPurchaseOrder,
      assignedTo: resolvedAssignedToName,
      assignedToId: data.assignedToId,
      startDate: data.startDate,
      dueDate: data.dueDate,
      status: data.status,
      preparedBy: data.preparedBy,
      preparedBySignature: data.preparedBySignature,
      operations: JSON.stringify((data.checkpoints || []).map(cp => ({ name: cp, status: "PENDING" }))),
    }
  })

  // If quotation is selected, load items automatically
  if (data.quotationId) {
    const quoteItems = await prisma.quotationItem.findMany({
      where: { quotationId: data.quotationId }
    })

    if (quoteItems.length > 0) {
      // Find matching item masters or handle missing links
      for (const qi of quoteItems) {
        let itemMaster = await prisma.itemMaster.findUnique({
          where: { itemCode: qi.itemCode }
        })

        if (!itemMaster) {
          itemMaster = await prisma.itemMaster.create({
            data: {
              itemCode: qi.itemCode,
              description: qi.name + (qi.spec ? ` - ${qi.spec}` : ''),
              sellingPrice: qi.unitPrice,
              unit: qi.unit || "PCS",
            }
          })
        }

        await prisma.jobOrderItem.create({
          data: {
            jobOrderId: jobOrder.id,
            itemMasterId: itemMaster.id,
            quantity: qi.qty,
            unitPrice: qi.unitPrice,
            totalPrice: qi.unitPrice * qi.qty
          }
        })
      }

      // Update Job Order Totals
      const items = await prisma.jobOrderItem.findMany({
        where: { jobOrderId: jobOrder.id },
        include: { itemMaster: true }
      })
      
      const totalCost = items.reduce((sum, i) => sum + (i.itemMaster.totalCost * i.quantity), 0)
      const totalPriceSum = items.reduce((sum, i) => sum + i.totalPrice, 0)
      
      await prisma.jobOrder.update({
        where: { id: jobOrder.id },
        data: { 
          totalCost,
          totalPrice: totalPriceSum
        }
      })
    }
  }
  
  revalidatePath("/dashboard/job-orders")
  if (data.quotationId) revalidatePath(`/dashboard/quotations/${data.quotationId}`)
  return jobOrder
}

export async function addJobOrderItem(joId: string, data: { 
  itemCode: string,
  description?: string,
  unit?: string,
  quantity: number,
  unitPrice?: number
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  let item = await prisma.itemMaster.findUnique({
    where: { itemCode: data.itemCode }
  })
  
  if (!item) {
    item = await prisma.itemMaster.create({
      data: {
        itemCode: data.itemCode,
        description: data.description || data.itemCode,
        unit: data.unit || "PCS",
        sellingPrice: data.unitPrice || 0
      }
    })
  }
  
  const unitPrice = data.unitPrice || item.sellingPrice || item.totalCost || 0
  const totalPrice = unitPrice * data.quantity
  
  // Create the item
  await prisma.jobOrderItem.create({
    data: {
      jobOrderId: joId,
      itemMasterId: item.id,
      quantity: data.quantity,
      unitPrice,
      totalPrice
    }
  })
  
  // Update Job Order Totals
  const items = await prisma.jobOrderItem.findMany({
    where: { jobOrderId: joId },
    include: { itemMaster: true }
  })
  
  const totalCost = items.reduce((sum, i) => sum + (i.itemMaster.totalCost * i.quantity), 0)
  const totalPriceSum = items.reduce((sum, i) => sum + i.totalPrice, 0)
  
  await prisma.jobOrder.update({
    where: { id: joId },
    data: { 
      totalCost,
      totalPrice: totalPriceSum
    }
  })
  
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

export async function removeJobOrderItem(joId: string, itemId: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await prisma.jobOrderItem.delete({
    where: { id: itemId }
  })
  
  const items = await prisma.jobOrderItem.findMany({
    where: { jobOrderId: joId },
    include: { itemMaster: true }
  })
  
  const totalCost = items.reduce((sum, i) => sum + (i.itemMaster.totalCost * i.quantity), 0)
  const totalPriceSum = items.reduce((sum, i) => sum + i.totalPrice, 0)
  
  await prisma.jobOrder.update({
    where: { id: joId },
    data: { 
      totalCost,
      totalPrice: totalPriceSum
    }
  })
  
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

export async function addBOQItem(joId: string, data: { material: string, quantity: number, unit: string }) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  if (!data.material || data.material.trim() === "") {
    throw new Error("Material name is required")
  }
  
  await prisma.bOQItem.create({
    data: {
      jobOrderId: joId,
      material: data.material,
      quantity: data.quantity || 1,
      unit: data.unit || "PCS",
      inStock: false
    }
  })
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

export async function toggleBOQInStock(itemId: string, inStock: boolean, joId: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await prisma.bOQItem.update({
    where: { id: itemId },
    data: { inStock }
  })
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

export async function deleteBOQItem(itemId: string, joId: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await prisma.bOQItem.delete({
    where: { id: itemId }
  })
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateOperations(id: string, operations: any[]) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await prisma.jobOrder.update({
    where: { id },
    data: {
      operations: JSON.stringify(operations)
    }
  })
  revalidatePath(`/dashboard/job-orders/${id}`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}

export async function assignJobOrderLead(id: string, employeeId: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  let assignedTo = null
  let assignedToId = null

  if (employeeId) {
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })
    if (employee) {
      assignedTo = employee.name
      assignedToId = employee.id
    }
  }

  await prisma.jobOrder.update({
    where: { id },
    data: {
      assignedTo,
      assignedToId
    }
  })
  
  revalidatePath(`/dashboard/job-orders/${id}`)
  return { success: true }
}

export async function reviseJobOrder(id: string, data: {
  clientPurchaseOrder?: string
  startDate?: Date
  dueDate?: Date
  items: {
    itemCode: string
    description: string
    quantity: number
    unitPrice: number
    unit: string
  }[]
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const session = await getServerSession(authOptions)
  
  return await prisma.$transaction(async (tx) => {
    const existing = await tx.jobOrder.findUnique({ where: { id } })
    if (!existing) throw new Error("Job Order not found")

    let newJobOrderNumber = existing.jobOrderNumber || ""
    const isLocked = existing.status !== "OPEN"

    if (isLocked) {
      // In-place revision bump
      if (!newJobOrderNumber.includes(' REV')) {
        newJobOrderNumber = `${newJobOrderNumber} REV1`
      } else {
        const parts = newJobOrderNumber.split(' REV')
        const currentRev = parseInt(parts[1], 10) || 0
        newJobOrderNumber = `${parts[0]} REV${currentRev + 1}`
      }
    }

    // 1. Update Core Data
    const updated = await tx.jobOrder.update({
      where: { id },
      data: {
        jobOrderNumber: newJobOrderNumber,
        clientPurchaseOrder: data.clientPurchaseOrder,
        startDate: data.startDate,
        dueDate: data.dueDate,
        revision: isLocked ? { increment: 1 } : undefined
      }
    })

    // 2. Sync Items
    await tx.jobOrderItem.deleteMany({ where: { jobOrderId: id } })
    let totalPriceSum = 0
    
    for (const item of data.items) {
      let itemMasterId: string
      if (item.itemCode) {
        let im = await tx.itemMaster.findUnique({ where: { itemCode: item.itemCode } })
        if (!im) {
          im = await tx.itemMaster.create({
            data: {
              itemCode: item.itemCode,
              description: item.description,
              unit: item.unit || "PCS",
              sellingPrice: item.unitPrice
            }
          })
        }
        itemMasterId = im.id
      } else {
        const tempCode = `TEMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`
        const im = await tx.itemMaster.create({
          data: {
            itemCode: tempCode,
            description: item.description,
            unit: item.unit || "PCS",
            sellingPrice: item.unitPrice
          }
        })
        itemMasterId = im.id
      }
      
      const lineTotal = item.quantity * item.unitPrice
      totalPriceSum += lineTotal

      await tx.jobOrderItem.create({
        data: {
          jobOrderId: id,
          itemMasterId: itemMasterId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: lineTotal
        }
      })
    }

    // Update JO Total
    await tx.jobOrder.update({
      where: { id },
      data: { totalPrice: totalPriceSum }
    })

    await tx.auditLog.create({
      data: {
        entityType: "JOB_ORDER",
        entityId: id,
        action: "REVISE",
        newState: existing.status,
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: isLocked ? `Revised to ${newJobOrderNumber} (In-Place)` : "Draft edited in-place (no revision change)"
      }
    })

    revalidatePath(`/dashboard/job-orders/${id}`)
    revalidatePath(`/dashboard/job-orders`)

    return { success: true, newJobOrderId: id }
  })
}

export async function getActiveJobOrders() {
  const session = await getServerSession(authOptions)
  if (!session) return []

  return await prisma.jobOrder.findMany({
    select: {
      id: true,
      jobOrderNumber: true
    },
    where: {
      status: {
        not: "CLOSED"
      }
    }
  })
}
