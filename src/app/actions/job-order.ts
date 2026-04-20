"use server"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { sendEmail, emailTemplates } from "@/lib/mail"

export async function updateJobOrderStatus(id: string, status: string) {
  const jobOrder = await prisma.jobOrder.update({
    where: { id },
    data: { status },
    include: {
      quotation: {
        include: { enquiry: { include: { client: { select: { name: true, clientCode: true, country: true, email: true } } } } }
      }
    }
  })

  if (status === "COMPLETED" && jobOrder.quotation.enquiry.client.email) {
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

export async function createManualJobOrder(data: {
  quotationId: string
  assignedTo?: string
  startDate?: Date
  status: string
}) {
  const jobOrder = await prisma.jobOrder.create({
    data: {
      quotationId: data.quotationId,
      assignedTo: data.assignedTo,
      startDate: data.startDate,
      status: data.status,
    }
  })

  revalidatePath("/dashboard/job-orders")
  revalidatePath(`/dashboard/quotations/${data.quotationId}`)
  return jobOrder
}

export async function addBOQItem(joId: string, data: { material: string, quantity: number, unit: string }) {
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
  await prisma.bOQItem.update({
    where: { id: itemId },
    data: { inStock }
  })
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

export async function deleteBOQItem(itemId: string, joId: string) {
  await prisma.bOQItem.delete({
    where: { id: itemId }
  })
  revalidatePath(`/dashboard/job-orders/${joId}`)
  return { success: true }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function updateOperations(id: string, operations: any[]) {
  await prisma.jobOrder.update({
    where: { id },
    data: {
      operations: JSON.stringify(operations)
    }
  })
  revalidatePath(`/dashboard/job-orders/${id}`)
  return { success: true }
}
