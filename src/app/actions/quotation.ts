"use server"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { sendEmail, emailTemplates } from "@/lib/mail"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export interface QuotationItem {
  id?: string
  itemCode: string
  name: string
  spec?: string
  unitPrice: number
  qty: number
}

export async function createQuotation(data: {
  enquiryId: string
  status?: string
  items: {
    itemCode: string
    name: string
    spec?: string
    unitPrice: number
    qty: number
  }[]
  preparedBy?: string
  preparedBySignature?: string
  approvedBySignature?: string
  paymentTerms?: string
  deliveryTerms?: string
  leadTime?: string
  validity?: string
  remarks?: string
}) {
  const session = await getServerSession(authOptions)
  
  const quotation = await prisma.$transaction(async (tx) => {
    const quote = await tx.quotation.create({
      data: {
        enquiryId: data.enquiryId,
        version: 1,
        status: data.preparedBy ? "SENT_FOR_APPROVAL" : (data.status || "DRAFT"),
        submittedBy: session?.user?.email,
        preparedBy: data.preparedBy,
        preparedBySignature: data.preparedBySignature,
        approvedBySignature: data.approvedBySignature,
        paymentTerms: data.paymentTerms,
        deliveryTerms: data.deliveryTerms,
        leadTime: data.leadTime,
        validity: data.validity,
        remarks: data.remarks,
        quotationItems: {
          create: data.items
        }
      },
      include: {
        enquiry: {
          include: { client: { select: { name: true, clientCode: true, country: true, email: true } } }
        },
        quotationItems: true
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quote.id,
        action: "CREATE",
        newState: quote.status,
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: "Initial quotation creation"
      }
    })

    for (const item of data.items) {
      if (item.itemCode) {
        const allItems = await tx.quotationItem.findMany({
          where: { itemCode: item.itemCode },
          select: { unitPrice: true }
        })
        if (allItems.length > 0) {
          const sum = allItems.reduce((acc, curr) => acc + curr.unitPrice, 0)
          const avg = sum / allItems.length
          await tx.itemMaster.update({
            where: { itemCode: item.itemCode },
            data: { sellingPrice: avg }
          })
        }
      }
    }

    return quote
  })

  revalidatePath(`/dashboard/quotations`)
  revalidatePath(`/dashboard/enquiries/${data.enquiryId}`)
  
  return quotation
}

export async function modifyQuotation(quotationId: string, items: QuotationItem[]) {
  const session = await getServerSession(authOptions)
  const oldQuotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { quotationItems: true }
  })

  if (!oldQuotation) throw new Error("Quotation not found")

  const newQuotation = await prisma.$transaction(async (tx) => {
    const newQuote = await tx.quotation.create({
      data: {
        enquiryId: oldQuotation.enquiryId,
        version: oldQuotation.version + 1,
        status: "DRAFT",
        submittedBy: session?.user?.email,
        quotationItems: {
          create: items.map(item => ({
            itemCode: item.itemCode,
            name: item.name,
            spec: item.spec,
            unitPrice: item.unitPrice,
            qty: item.qty
          }))
        }
      }
    })

    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "MODIFIED",
        finalStatus: "PENDING"
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: newQuote.id,
        action: "REVISE",
        newState: "DRAFT",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: `Revised from version ${oldQuotation.version}`
      }
    })

    for (const item of items) {
      if (item.itemCode) {
        const allItems = await tx.quotationItem.findMany({
          where: { itemCode: item.itemCode },
          select: { unitPrice: true }
        })
        if (allItems.length > 0) {
          const sum = allItems.reduce((acc, curr) => acc + curr.unitPrice, 0)
          const avg = sum / allItems.length
          await tx.itemMaster.update({
            where: { itemCode: item.itemCode },
            data: { sellingPrice: avg }
          })
        }
      }
    }

    return newQuote
  })

  revalidatePath(`/dashboard/quotations`)
  return newQuotation
}

export async function submitQuotationForApproval(quotationId: string) {
  const session = await getServerSession(authOptions)
  
  await prisma.$transaction(async (tx) => {
    const quote = await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "SENT_FOR_APPROVAL",
        finalStatus: "PENDING"
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "SUBMIT_FOR_APPROVAL",
        previousState: "DRAFT",
        newState: "SENT_FOR_APPROVAL",
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })
  })

  // Notify Management
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" } })
  for (const admin of admins) {
    if (admin.email) {
      await sendEmail({
        to: admin.email,
        subject: `Quotation Approval Required: QUT-${quotationId.slice(0, 8).toUpperCase()}`,
        html: `<p>A new quotation requires your approval.</p><p><a href="${process.env.NEXTAUTH_URL}/dashboard/quotations/${quotationId}">View Quotation</a></p>`
      })
    }
  }

  // In a real app, notify management here
  revalidatePath(`/dashboard/quotations/${quotationId}`)
  return { success: true }
}

export async function approveQuotation(quotationId: string, comments?: string, authorizedName?: string, signatureData?: string) {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Only Administrators can approve quotations")
  }
  
  const quotation = await prisma.$transaction(async (tx) => {
    const quote = await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "APPROVED",
        finalStatus: "PENDING",
        approvedBy: authorizedName || session?.user?.email,
        approvedBySignature: signatureData,
        approvalComments: comments 
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "APPROVE",
        previousState: "SENT_FOR_APPROVAL",
        newState: "APPROVED",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments
      }
    })

    return quote
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}

export async function rejectQuotation(quotationId: string, comments: string) {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Only Administrators can reject quotations")
  }
  
  await prisma.$transaction(async (tx) => {
    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "REJECTED",
        finalStatus: "PENDING",
        approvalComments: comments 
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "REJECT",
        previousState: "SENT_FOR_APPROVAL",
        newState: "REJECTED",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments
      }
    })
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  return { success: true }
}

export async function sendQuotationToClient(quotationId: string) {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Only Administrators can send quotations to clients")
  }
  
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: {
      enquiry: { include: { client: true } },
      quotationItems: true
    }
  })

  if (!quotation) throw new Error("Quotation not found")
  if (quotation.status !== "APPROVED") throw new Error("Quotation must be approved before sending to client")

  await prisma.$transaction(async (tx) => {
    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "SENT",
        sentAt: new Date()
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "SEND_TO_CLIENT",
        previousState: "APPROVED",
        newState: "SENT",
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })
  })

  // Send Email Notification
  if (quotation.enquiry.client.email) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const total = quotation.quotationItems.reduce((acc: number, item: any) => acc + (item.qty * item.unitPrice), 0)
    const template = emailTemplates.quotationSent(`QUT-${quotation.id.slice(0, 8).toUpperCase()}`, total)
    await sendEmail({
      to: quotation.enquiry.client.email,
      subject: template.subject,
      html: template.html
    })
  }

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  return { success: true }
}

export async function updateQuotationStatus(quotationId: string, status: string) {
  await prisma.quotation.update({
    where: { id: quotationId },
    data: { 
      status,
      finalStatus: "PENDING"
    }
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  revalidatePath(`/dashboard/quotations`)
  return { success: true }
}
export async function updateQuotationFinalStatus(quotationId: string, finalStatus: string) {
  await prisma.quotation.update({
    where: { id: quotationId },
    data: { finalStatus }
  })

  revalidatePath(`/dashboard/quotations`)
  return { success: true }
}

export async function updateQuotationClientResponse(quotationId: string, clientResponse: string) {
  await prisma.quotation.update({
    where: { id: quotationId },
    data: { clientResponse }
  })

  revalidatePath(`/dashboard/quotations`)
  return { success: true }
}

export async function createJobOrderFromQuotation(quotationId: string) {
  const session = await getServerSession(authOptions)
  
  const existing = await prisma.jobOrder.findFirst({
    where: { quotationId }
  })
  
  if (existing) throw new Error("Job Order already exists for this quotation")

  await prisma.jobOrder.create({
    data: {
      quotationId,
      status: "OPEN",
    }
  })

  await prisma.auditLog.create({
    data: {
      entityType: "QUOTATION",
      entityId: quotationId,
      action: "CREATE_JOB_ORDER",
      newState: "JOB_ORDER_CREATED",
      userId: session?.user?.id,
      userName: session?.user?.name,
      comments: "Manual job order creation after client approval"
    }
  })

  revalidatePath(`/dashboard/quotations`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}
