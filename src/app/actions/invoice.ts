"use server"
import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { sendEmail, emailTemplates } from "@/lib/mail"

export async function createInvoice(jobOrderId: string, remarks?: string) {
  const jobOrder = await prisma.jobOrder.findUnique({
    where: { id: jobOrderId },
    include: {
      client: true,
      quotation: {
        include: {
          quotationItems: true,
          enquiry: { include: { client: true } }
        }
      }
    }
  })

  if (!jobOrder) throw new Error("Job Order not found")

  // Snapshot client details at time of invoice creation
  const client = jobOrder.quotation?.enquiry?.client || jobOrder.client

  // Calculate amounts from Job Order Totals
  const subtotal = jobOrder.totalPrice || 0
  const vatAmount = subtotal * 0.05
  const total = subtotal + vatAmount

  const year = new Date().getFullYear()
  const randomSuffix = Math.floor(1000 + Math.random() * 9000)
  const invoiceNumber = `JSF-TINV-${year}-${randomSuffix}`

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      jobOrderId,
      type: "TAX",
      amount: total,
      vatAmount,
      status: "DRAFT",
      issuedAt: new Date(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      remarks: remarks || "- CDC (100 % payment by cheque on delivery).",
      // Always snapshot client info so AR Aging, PDC list, ledger never show "Unknown"
      clientName:    client?.name    || null,
      clientEmail:   client?.email   || null,
      clientTrn:     client?.trn     || null,
      clientAddress: client?.address || null,
      clientPhone:   client?.phone   || null,
    }
  })

  revalidatePath(`/dashboard/job-orders/${jobOrderId}`)
  revalidatePath("/dashboard/invoices")
  return invoice
}

export async function createProformaInvoice(quotationId: string, data: {
  amount: number,
  vatAmount: number,
  paymentTerms: string,
  remarks?: string,
  dueDate: Date,
  lpoNumber?: string,
  authorizedByName?: string,
  authorizedBySignature?: string
}) {
  const year = new Date().getFullYear()
  const randomSuffix = Math.floor(1000 + Math.random() * 9000)
  const invoiceNumber = `JSF-PRO-${year}-${randomSuffix}`

  // Resolve client from quotation chain — snapshot so it always shows correctly
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { enquiry: { include: { client: true } } }
  })
  const client = quotation?.enquiry?.client

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      quotationId,
      type: "PROFORMA",
      amount: data.amount + data.vatAmount,
      vatAmount: data.vatAmount,
      paymentTerms: data.paymentTerms,
      dueDate: data.dueDate,
      status: data.authorizedBySignature ? "PENDING" : "NOT SIGNED",
      issuedAt: new Date(),
      remarks: data.remarks || "- CDC (100 % payment by cheque on delivery).",
      lpoNumber: data.lpoNumber,
      authorizedByName: data.authorizedByName,
      authorizedBySignature: data.authorizedBySignature,
      // Always snapshot client info on creation
      clientName:    client?.name    || null,
      clientEmail:   client?.email   || null,
      clientTrn:     client?.trn     || null,
      clientAddress: client?.address || null,
      clientPhone:   client?.phone   || null,
    }
  })

  revalidatePath("/dashboard/invoices")
  return invoice
}

export async function createTaxInvoiceFromDO(deliveryOrderId: string, jobOrderId: string, amount: number, remarks?: string) {
  const randomSuffix = Math.floor(1000 + Math.random() * 9000)
  const invoiceNumber = `JSF-TINV-25-${randomSuffix}`
  const vatAmount = amount * 0.05
  const dueDate = new Date()
  dueDate.setDate(dueDate.getDate() + 15) // Default 15 days for tax invoices

  // Resolve clientName from the DO → JobOrder → Quotation → Enquiry → Client chain
  const deliveryOrder = await prisma.deliveryOrder.findUnique({
    where: { id: deliveryOrderId },
    include: {
      jobOrder: {
        include: {
          quotation: {
            include: { enquiry: { include: { client: true } } }
          },
          client: true
        }
      }
    }
  })

  const client = deliveryOrder?.jobOrder?.quotation?.enquiry?.client ||
                 deliveryOrder?.jobOrder?.client

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      deliveryOrderId,
      jobOrderId,
      type: "TAX",
      amount: amount + vatAmount,
      vatAmount,
      dueDate,
      status: "ISSUED",  // Mark as ISSUED immediately — not DRAFT
      issuedAt: new Date(),
      remarks: remarks || "- CDC (100 % payment by cheque on delivery).",
      // Snapshot client details for the invoice
      clientName: client?.name || null,
      clientEmail: client?.email || null,
      clientAddress: client?.address || null,
      clientTrn: client?.trn || null,
    }
  })

  // AUTO-JOURNAL: Fire immediately on creation — DR Debtors / CR Sales / CR VAT
  try {
    const { generateInvoiceJournalEntry } = await import("@/app/actions/accounting")
    await generateInvoiceJournalEntry(invoice.id)
  } catch (journalError) {
    console.error("Auto-journal failed for invoice", invoice.invoiceNumber, journalError)
    // Don't throw — invoice is created, journal failure should not block the flow
  }

  revalidatePath("/dashboard/invoices")
  revalidatePath(`/dashboard/delivery-orders/${deliveryOrderId}`)
  revalidatePath("/dashboard/accounts/journals")
  return invoice
}

export async function getInvoice(id: string) {
  return await prisma.invoice.findUnique({
    where: { id },
    include: {
      jobOrder: {
        include: {
          quotation: {
            include: { enquiry: { include: { client: true } } }
          },
          items: { include: { itemMaster: true } }
        }
      },
      quotation: {
        include: { 
          enquiry: { include: { client: true } },
          quotationItems: true 
        }
      },
      deliveryOrder: {
        include: {
          items: {
            include: { jobOrderItem: { include: { itemMaster: true } } }
          }
        }
      },
      payments: {
        include: {
          account: { select: { name: true, accountNumber: true } }
        },
        orderBy: { date: 'desc' }
      },
      items: true,
    }
  })
}

export async function createManualInvoice(data: {
  jobOrderId: string
  amount: number
  vatAmount: number
  status: string
  dueDate: Date
  remarks?: string
  clientName?: string
  clientTrn?: string
  clientAddress?: string
  clientEmail?: string
  clientPhone?: string
  lpoNumber?: string
  items: {
    jobOrderItemId?: string
    description: string
    unit: string
    unitPrice: number
    quantity: number
    total: number
  }[]
}) {
  const yearStr = new Date().getFullYear().toString().slice(-2)
  const count = await prisma.invoice.count({
    where: {
      type: "TAX",
      issuedAt: {
        gte: new Date(new Date().getFullYear(), 0, 1),
        lt: new Date(new Date().getFullYear() + 1, 0, 1)
      }
    }
  })
  const sequence = (count + 1).toString().padStart(2, '0')
  const invoiceNumber = `JSF-TINV-${yearStr}-${sequence}`

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber,
      jobOrderId: data.jobOrderId,
      amount: data.amount,
      vatAmount: data.vatAmount,
      status: data.status,
      dueDate: data.dueDate,
      issuedAt: new Date(),
      remarks: data.remarks || "- CDC (100 % payment by cheque on delivery).",
      clientName: data.clientName,
      clientTrn: data.clientTrn,
      clientAddress: data.clientAddress,
      clientEmail: data.clientEmail,
      clientPhone: data.clientPhone,
      lpoNumber: data.lpoNumber,
      items: {
        create: data.items.map(i => ({
          jobOrderItemId: i.jobOrderItemId,
          description: i.description,
          unit: i.unit,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          total: i.total
        }))
      }
    }
  })

  revalidatePath("/dashboard/invoices")
  revalidatePath(`/dashboard/job-orders/${data.jobOrderId}`)

  // AUTO-JOURNAL: fire for ISSUED/SENT invoices immediately
  if (data.status !== "DRAFT") {
    try {
      const { generateInvoiceJournalEntry } = await import("@/app/actions/accounting")
      await generateInvoiceJournalEntry(invoice.id)
    } catch (err) {
      console.error("Auto-journal failed for manual invoice", invoice.invoiceNumber, err)
    }
  }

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
  if (status === "SENT") {
    // 1. Generate Accounting Journal Entry (Double-Entry)
    // We import dynamically or standard way to avoid circular dependency if any.
    // Wait, let's just use the action directly.
    const { generateInvoiceJournalEntry } = await import("@/app/actions/accounting");
    await generateInvoiceJournalEntry(invoice.id);

    // 2. Send Email
    if (clientEmail) {
      const template = emailTemplates.invoiceIssued(invoice.invoiceNumber, invoice.amount)
      await sendEmail({
        to: clientEmail,
        subject: template.subject,
        html: template.html
      })
    }
  }

  revalidatePath(`/dashboard/invoices/${id}`)
  revalidatePath("/dashboard/invoices")
  return { success: true }
}

export async function deleteInvoice(id: string) {
  await prisma.$transaction(async (tx) => {
    // Find if there is a Journal Entry auto-generated for this invoice
    const autoJournal = await tx.journalEntry.findFirst({
      where: {
        sourceType: "INVOICE",
        sourceId: id
      }
    });

    // If an auto-journal exists, delete it first (this will cascade to its JournalLines)
    if (autoJournal) {
      await tx.journalEntry.delete({
        where: { id: autoJournal.id }
      });
    }

    // Now delete the invoice (this will now cascade to CustomerTransactions because of Phase 1 Schema changes)
    await tx.invoice.delete({
      where: { id }
    });
  });
  
  revalidatePath("/dashboard/invoices");
  return { success: true };
}

export async function reviseProformaInvoice(id: string, updates: { 
  paymentTerms?: string
  deliveryTerms?: string
  dueDate?: Date
  remarks?: string
  authorizedByName?: string
  authorizedBySignature?: string
}) {
  const existing = await prisma.invoice.findUnique({
    where: { id },
    include: { items: true }
  })

  if (!existing) throw new Error("Invoice not found")
  if (existing.type !== "PROFORMA") throw new Error("Can only revise Proforma Invoices")

  const baseNumber = existing.invoiceNumber.split('-REV')[0]
  const newRevisionNumber = existing.revision + 1
  const newInvoiceNumber = `${baseNumber}-REV${newRevisionNumber}`

  const newInvoice = await prisma.$transaction(async (tx) => {
    // Mark old as superseded
    await tx.invoice.update({
      where: { id },
      data: { status: "SUPERSEDED" }
    })

    // Create new revision
    return await tx.invoice.create({
      data: {
        invoiceNumber: newInvoiceNumber,
        type: "PROFORMA",
        revision: newRevisionNumber,
        jobOrderId: existing.jobOrderId,
        quotationId: existing.quotationId,
        amount: existing.amount,
        vatAmount: existing.vatAmount,
        status: (updates.authorizedBySignature ?? existing.authorizedBySignature) ? "PENDING" : "NOT SIGNED",
        issuedAt: new Date(),
        dueDate: updates.dueDate ?? existing.dueDate,
        paymentTerms: updates.paymentTerms ?? existing.paymentTerms,
        deliveryTerms: updates.deliveryTerms ?? existing.deliveryTerms,
        remarks: updates.remarks ?? existing.remarks,
        clientName: existing.clientName,
        clientTrn: existing.clientTrn,
        clientAddress: existing.clientAddress,
        clientEmail: existing.clientEmail,
        clientPhone: existing.clientPhone,
        lpoNumber: existing.lpoNumber,
        authorizedByName: updates.authorizedByName ?? existing.authorizedByName,
        authorizedBySignature: updates.authorizedBySignature ?? existing.authorizedBySignature,
        items: {
          create: existing.items.map(i => ({
            jobOrderItemId: i.jobOrderItemId,
            description: i.description,
            unit: i.unit,
            unitPrice: i.unitPrice,
            quantity: i.quantity,
            total: i.total
          }))
        }
      }
    })
  })

  revalidatePath("/dashboard/invoices")
  revalidatePath(`/dashboard/invoices/${existing.id}`)
  
  return newInvoice
}


export async function handleInvoiceUpdateAction(invoiceId: string, status: string) {
  await updateInvoiceStatus(invoiceId, status)
}

export async function signInvoice(id: string, data: { authorizedByName: string; authorizedBySignature: string }) {
  try {
    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        authorizedByName: data.authorizedByName,
        authorizedBySignature: data.authorizedBySignature,
        status: "ISSUED"
      }
    })
    revalidatePath("/dashboard/invoices")
    revalidatePath(`/dashboard/invoices/${id}`)
    return { success: true, invoice: updated }
  } catch (error: any) {
    console.error("Failed to sign invoice:", error)
    return { success: false, error: error.message }
  }
}

export async function reviseInvoice(id: string) {
  try {
    const invoice = await prisma.invoice.findUnique({ where: { id } })
    if (!invoice) throw new Error("Invoice not found")

    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        revision: { increment: 1 },
        status: "DRAFT",
        authorizedByName: null,
        authorizedBySignature: null,
      }
    })
    revalidatePath("/dashboard/invoices")
    revalidatePath(`/dashboard/invoices/${id}`)
    return { success: true, invoice: updated }
  } catch (error: any) {
    console.error("Failed to revise invoice:", error)
    return { success: false, error: error.message }
  }
}
