"use server"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { sendEmail, emailTemplates } from "@/lib/mail"

export async function createInvoice(jobOrderId: string) {
  const jobOrder = await prisma.jobOrder.findUnique({
    where: { id: jobOrderId },
    include: {
      quotation: {
        include: {
          quotationItems: true
        }
      }
    }
  })

  if (!jobOrder) throw new Error("Job Order not found")
  
  // Calculate amounts from Quotation
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const subtotal = jobOrder.quotation.quotationItems.reduce((acc: number, item: any) => acc + (item.qty * item.unitPrice), 0)
  const vatAmount = subtotal * 0.05
  const total = subtotal + vatAmount

  // Generate unique invoice number: INV-YEAR-RANDOM
  const year = new Date().getFullYear()
  const randomSuffix = Math.floor(1000 + Math.random() * 9000)
  const invoiceNumber = `INV-${year}-${randomSuffix}`

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      jobOrderId,
      amount: total,
      vatAmount,
      status: "DRAFT",
      issuedAt: new Date(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000) // Default 14 days
    }
  })

  revalidatePath(`/dashboard/job-orders/${jobOrderId}`)
  revalidatePath("/dashboard/invoices")
  return invoice
}

export async function createManualInvoice(data: {
  jobOrderId: string
  invoiceNumber: string
  amount: number
  vatAmount: number
  status: string
  dueDate: Date
}) {
  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber: data.invoiceNumber,
      jobOrderId: data.jobOrderId,
      amount: data.amount,
      vatAmount: data.vatAmount,
      status: data.status,
      dueDate: data.dueDate,
      issuedAt: new Date(),
    }
  })

  revalidatePath("/dashboard/invoices")
  revalidatePath(`/dashboard/job-orders/${data.jobOrderId}`)
  return invoice
}

export async function updateInvoiceStatus(id: string, status: string) {
  const invoice = await prisma.invoice.update({
    where: { id },
    data: { status },
    include: {
      jobOrder: {
        include: {
          quotation: {
            include: { enquiry: { include: { client: { select: { name: true, clientCode: true, country: true, email: true } } } } }
          }
        }
      }
    }
  })

  // Notify when sent to client
  const clientEmail = invoice.jobOrder?.quotation?.enquiry?.client?.email
  if (status === "SENT" && clientEmail) {
    const template = emailTemplates.invoiceIssued(invoice.invoiceNumber, invoice.amount)
    await sendEmail({
      to: clientEmail,
      subject: template.subject,
      html: template.html
    })
  }

  revalidatePath(`/dashboard/invoices/${id}`)
  revalidatePath("/dashboard/invoices")
  return { success: true }
}

export async function deleteInvoice(id: string) {
  await prisma.invoice.delete({
    where: { id }
  })
  revalidatePath("/dashboard/invoices")
  return { success: true }
}

export async function handleInvoiceUpdateAction(invoiceId: string, status: string) {
  await updateInvoiceStatus(invoiceId, status)
}
