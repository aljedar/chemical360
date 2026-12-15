"use server"
import { logActivity } from "@/lib/services/audit-service"
import { evaluateDocumentRevisionState } from "@/lib/revision-governance"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
import { getNextSequenceValue } from "@/lib/sequences"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { sendEmail, emailTemplates } from "@/lib/mail"

export async function createInvoice(jobOrderId: string, remarks?: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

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
  
  let invoice;
  let retries = 5;
  while (retries > 0) {
    try {
      const invoiceNumber = await getNextSequenceValue("TAX_INVOICE")

      invoice = await prisma.invoice.create({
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
      break;
    } catch (e: any) {
      if (e.code === 'P2002' && e.meta?.target?.includes('invoiceNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique Invoice number. Please try again.");
      } else {
        throw e;
      }
    }
  }

  if (!invoice) throw new Error("Failed to create invoice")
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
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const year = new Date().getFullYear()

  // Resolve client from quotation chain — snapshot so it always shows correctly
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { quotationItems: true, enquiry: { include: { client: true } } }
  })
  const client = quotation?.enquiry?.client

  let invoice;
  let retries = 5;
  while (retries > 0) {
    try {
      const invoiceNumber = await getNextSequenceValue("PROFORMA_INVOICE")
      const qItems = quotation?.quotationItems || []
      const itemsToCreate = qItems.map(i => {
        const qty = Number(i.qty) || 0
        const price = Number(i.unitPrice) || 0
        return {
          description: i.name + (i.spec ? ` (${i.spec})` : ""),
          unit: i.unit || "PCS",
          unitPrice: price,
          quantity: qty,
          total: qty * price
        }
      })

      invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          quotationId,
          type: "PROFORMA",
          amount: data.amount + data.vatAmount,
          vatAmount: data.vatAmount,
          paymentTerms: data.paymentTerms,
          dueDate: data.dueDate,
          status: data.authorizedBySignature ? "PENDING" : "DRAFT",
          revision: 0,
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
          ...(itemsToCreate.length > 0 ? {
            items: {
              create: itemsToCreate
            }
          } : {})
        }
      })
      break;
    } catch (e: any) {
      if (e.code === 'P2002' && e.meta?.target?.includes('invoiceNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique Proforma Invoice number. Please try again.");
      } else {
        throw e;
      }
    }
  }

  if (!invoice) throw new Error("Failed to create invoice")
  revalidatePath("/dashboard/invoices")
  return invoice
}

export async function createTaxInvoiceFromDO(deliveryOrderId: string, jobOrderId: string, amount: number, remarks?: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");


  const vatAmount = amount * 0.05
  const dueDate = new Date()
  dueDate.setDate(dueDate.getDate() + 15) // Default 15 days for tax invoices

  // Resolve clientName from the DO → JobOrder → Quotation → Enquiry → Client chain
  const deliveryOrder = await prisma.deliveryOrder.findUnique({
    where: { id: deliveryOrderId },
    include: {
      items: {
        include: {
          jobOrderItem: {
            include: { itemMaster: true }
          }
        }
      },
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

  let invoice;
  let retries = 5;
  while (retries > 0) {
    try {
      const invoiceNumber = await getNextSequenceValue("TAX_INVOICE")

      const doItems = deliveryOrder?.items || []
      const itemsToCreate = doItems.map(i => {
        const qty = Number(i.qtyDelivered) || 0
        const price = Number(i.jobOrderItem?.unitPrice) || 0
        const itemDesc = i.jobOrderItem?.itemMaster?.description || (i.jobOrderItem as any)?.description || "Item"
        const itemUnit = i.jobOrderItem?.itemMaster?.unit || "PCS"
        return {
          jobOrderItemId: i.jobOrderItemId || i.jobOrderItem?.id || null,
          description: itemDesc,
          unit: itemUnit,
          unitPrice: price,
          quantity: qty,
          total: qty * price
        }
      })

      invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          deliveryOrderId,
          jobOrderId,
          type: "TAX",
          amount: amount + vatAmount,
          vatAmount,
          dueDate,
          status: "DRAFT",
          revision: 0,
          issuedAt: new Date(),
          remarks: remarks || "- CDC (100 % payment by cheque on delivery).",
          // Snapshot client details for the invoice
          clientName: client?.name || null,
          clientEmail: client?.email || null,
          clientAddress: client?.address || null,
          clientTrn: client?.trn || null,
          ...(itemsToCreate.length > 0 ? {
            items: {
              create: itemsToCreate
            }
          } : {})
        }
      })
      break;
    } catch (e: any) {
      if (e.code === 'P2002' && e.meta?.target?.includes('invoiceNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique Invoice number. Please try again.");
      } else {
        throw e;
      }
    }
  }

  if (!invoice) throw new Error("Failed to create invoice")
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
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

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
  preparedBy?: string
  preparedBySignature?: string
  authorizedByName?: string
  authorizedBySignature?: string
  items: {
    jobOrderItemId?: string
    description: string
    unit: string
    unitPrice: number
    quantity: number
    total: number
  }[]
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const yearStr = new Date().getFullYear().toString().slice(-2)

  let invoice;
  let retries = 3;
  while (retries > 0) {
    try {
      const invoiceNumber = await getNextSequenceValue("TAX_INVOICE")

      const itemsSubtotal = (data.items && data.items.length > 0)
        ? data.items.reduce((s, i) => s + (i.total || (i.quantity * i.unitPrice)), 0)
        : data.amount;
      const calculatedVat = Math.round((itemsSubtotal * 0.05) * 100) / 100;
      const calculatedGross = Math.round((itemsSubtotal + calculatedVat) * 100) / 100;

      invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          jobOrderId: data.jobOrderId,
          amount: calculatedGross,
          vatAmount: calculatedVat,
          status: data.authorizedBySignature ? "ISSUED" : "DRAFT",
          dueDate: data.dueDate,
          issuedAt: new Date(),
          remarks: data.remarks || "- CDC (100 % payment by cheque on delivery).",
          clientName: data.clientName,
          clientTrn: data.clientTrn,
          clientAddress: data.clientAddress,
          clientEmail: data.clientEmail,
          clientPhone: data.clientPhone,
          lpoNumber: data.lpoNumber,
          preparedBy: data.preparedBy,
          preparedBySignature: data.preparedBySignature,
          authorizedByName: data.authorizedByName,
          authorizedBySignature: data.authorizedBySignature,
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
      break;
    } catch (e: any) {
      if (e.code === 'P2002' && e.meta?.target?.includes('invoiceNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique Invoice number. Please try again.");
      } else {
        throw e;
      }
    }
  }

  if (!invoice) throw new Error("Failed to create invoice")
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
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const existing = await prisma.invoice.findUnique({ where: { id }, select: { status: true } });
  if (existing && (existing.status === "PAID" || existing.status === "PARTIAL")) {
    throw new Error("Cannot manually modify the status of an invoice that has applied payments. Status is locked.");
  }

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
  const { requireAdmin } = await import("@/lib/auth");
  await requireAdmin();

  const existing = await prisma.invoice.findUnique({ where: { id }, select: { invoiceNumber: true, status: true, amountPaid: true } });
  if (existing && (existing.status === "PAID" || existing.status === "PARTIAL" || existing.amountPaid > 0)) {
    throw new Error("Cannot delete an invoice that has applied payments. Please process a formal reversal or issue a Credit Note.");
  }

  await prisma.$transaction(async (tx) => {
    // Find all Journal Entries auto-generated for this invoice (by sourceId or reference)
    const autoJournals = await tx.journalEntry.findMany({
      where: {
        OR: [
          { sourceType: "INVOICE", sourceId: id },
          ...(existing?.invoiceNumber ? [{ reference: existing.invoiceNumber }] : [])
        ]
      },
      select: { id: true }
    });

    if (autoJournals.length > 0) {
      const journalIds = autoJournals.map(j => j.id);
      await tx.journalLine.deleteMany({
        where: { journalEntryId: { in: journalIds } }
      });
      await tx.journalEntry.deleteMany({
        where: { id: { in: journalIds } }
      });
    }

    // Now delete the invoice (this will cascade to CustomerTransactions)
    await tx.invoice.delete({
      where: { id }
    });
  });
  
  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/accounts/reports/trial-balance");
  revalidatePath("/dashboard/accounts/reports/profit-and-loss");
  revalidatePath("/dashboard/accounts/reports/subledger");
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
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const existing = await prisma.invoice.findUnique({
    where: { id },
    include: { items: true }
  })

  if (!existing) throw new Error("Invoice not found")

  const isInPlace = existing.status === "DRAFT" || existing.status === "NOT SIGNED"

  const baseNumber = existing.invoiceNumber.split('-REV')[0]
  const newRevisionNumber = isInPlace ? existing.revision : existing.revision + 1
  const newInvoiceNumber = isInPlace ? existing.invoiceNumber : `${baseNumber}-REV${newRevisionNumber}`

  const newInvoice = await prisma.$transaction(async (tx) => {
    if (isInPlace) {
      return await tx.invoice.update({
        where: { id },
        data: {
          dueDate: updates.dueDate ?? existing.dueDate,
          paymentTerms: updates.paymentTerms !== undefined ? updates.paymentTerms : existing.paymentTerms,
          deliveryTerms: updates.deliveryTerms !== undefined ? updates.deliveryTerms : existing.deliveryTerms,
          remarks: updates.remarks !== undefined ? updates.remarks : existing.remarks,
          authorizedByName: updates.authorizedByName,
          authorizedBySignature: updates.authorizedBySignature,
          status: updates.authorizedBySignature ? "PENDING" : "DRAFT",
        }
      })
    } else {
      // Mark old as superseded
      await tx.invoice.update({
        where: { id },
        data: { status: "SUPERSEDED" }
      })

      // Create new revision
      return await tx.invoice.create({
        data: {
          invoiceNumber: newInvoiceNumber,
          type: existing.type,
          revision: newRevisionNumber,
          jobOrderId: existing.jobOrderId,
          quotationId: existing.quotationId,
          amount: existing.amount,
          vatAmount: existing.vatAmount,
          status: "DRAFT", // New revision starts as DRAFT with cleared signature
          issuedAt: new Date(),
          dueDate: updates.dueDate ?? existing.dueDate,
          paymentTerms: updates.paymentTerms !== undefined ? updates.paymentTerms : existing.paymentTerms,
          deliveryTerms: updates.deliveryTerms !== undefined ? updates.deliveryTerms : existing.deliveryTerms,
          remarks: updates.remarks !== undefined ? updates.remarks : existing.remarks,
          clientName: existing.clientName,
          clientTrn: existing.clientTrn,
          clientAddress: existing.clientAddress,
          clientEmail: existing.clientEmail,
          clientPhone: existing.clientPhone,
          lpoNumber: existing.lpoNumber,
          authorizedByName: null,
          authorizedBySignature: null,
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
    }
  })

  revalidatePath("/dashboard/invoices")
  revalidatePath(`/dashboard/invoices/${existing.id}`)
  
  return newInvoice
}

export async function reviseTaxInvoice(id: string, updates: { 
  issuedAt?: Date
  paymentTerms?: string
  deliveryTerms?: string
  dueDate?: Date
  remarks?: string
  authorizedByName?: string
  authorizedBySignature?: string
  items?: any[]
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const existing = await prisma.invoice.findUnique({
    where: { id },
    include: { items: true }
  })

  if (!existing) throw new Error("Invoice not found")

  const gov = evaluateDocumentRevisionState({
    status: existing.status,
    revision: existing.revision,
    authorizedByName: existing.authorizedByName,
    authorizedBySignature: existing.authorizedBySignature
  });
  const newRevision = gov.nextRevision;
  const resetSignatures = gov.isApprovedOrIssued && !updates.authorizedBySignature;

  let newAmount = existing.amount
  let newVatAmount = existing.vatAmount

  if (updates.items && Array.isArray(updates.items) && updates.items.length > 0) {
    const sanitizedItems = updates.items.map(i => {
      const qty = Number(i.quantity) || 0
      const price = Number(i.unitPrice) || 0
      const itemTotal = qty * price
      return {
        jobOrderItemId: i.jobOrderItemId || null,
        description: i.description || "Item",
        unit: i.unit || "PCS",
        unitPrice: price,
        quantity: qty,
        total: itemTotal
      }
    })

    const subtotal = sanitizedItems.reduce((sum, i) => sum + i.total, 0)
    newVatAmount = Math.round((subtotal * 0.05) * 100) / 100
    newAmount = Math.round((subtotal + newVatAmount) * 100) / 100

    await prisma.$transaction([
      prisma.invoiceItem.deleteMany({ where: { invoiceId: id } }),
      prisma.invoiceItem.createMany({
        data: sanitizedItems.map(i => ({
          invoiceId: id,
          jobOrderItemId: i.jobOrderItemId,
          description: i.description,
          unit: i.unit,
          unitPrice: i.unitPrice,
          quantity: i.quantity,
          total: i.total
        }))
      })
    ])
  }

  const newIssuedAt = updates.issuedAt ?? existing.issuedAt

  const updatedInvoice = await prisma.invoice.update({
    where: { id },
    data: {
      revision: newRevision,
      amount: newAmount,
      vatAmount: newVatAmount,
      issuedAt: newIssuedAt,
      dueDate: updates.dueDate ?? existing.dueDate,
      paymentTerms: updates.paymentTerms !== undefined ? updates.paymentTerms : existing.paymentTerms,
      deliveryTerms: updates.deliveryTerms !== undefined ? updates.deliveryTerms : existing.deliveryTerms,
      remarks: updates.remarks !== undefined ? updates.remarks : existing.remarks,
      authorizedByName: resetSignatures ? null : (updates.authorizedByName !== undefined ? updates.authorizedByName : existing.authorizedByName),
      authorizedBySignature: resetSignatures ? null : (updates.authorizedBySignature !== undefined ? updates.authorizedBySignature : existing.authorizedBySignature),
      ...(resetSignatures ? { status: "DRAFT" } : {}),
      ...(updates.authorizedBySignature && existing.status === "DRAFT" ? { status: "PENDING" } : {})
    }
  })

  // Sync journal entry date if exists
  if (updates.issuedAt) {
    await prisma.journalEntry.updateMany({
      where: { sourceType: "INVOICE", sourceId: id },
      data: { date: updates.issuedAt }
    })
  }

  revalidatePath("/dashboard/invoices")
  revalidatePath(`/dashboard/invoices/${existing.id}`)
  
  return updatedInvoice
}

export async function handleInvoiceUpdateAction(invoiceId: string, status: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  await updateInvoiceStatus(invoiceId, status)
}

export async function signInvoice(id: string, data: { authorizedByName: string; authorizedBySignature: string }) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  const existing = await prisma.invoice.findUnique({ where: { id }, select: { status: true } });
  if (existing && (existing.status === "PAID" || existing.status === "PARTIAL")) {
    throw new Error("Cannot sign an invoice that has already been paid or partially paid.");
  }

  try {
    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        authorizedByName: data.authorizedByName,
        authorizedBySignature: data.authorizedBySignature,
        status: "ISSUED"
      }
    })

    await logActivity({
      entityType: "INVOICE",
      entityId: id,
      action: "SIGNED_AND_ISSUED",
      previousState: existing?.status || "DRAFT",
      newState: "ISSUED",
      userName: data.authorizedByName,
      comments: `Digitally signed and issued by ${data.authorizedByName}`
    })

    revalidatePath("/dashboard/invoices")
    revalidatePath(`/dashboard/invoices/${id}`)
    return { success: true, invoice: updated }
  } catch (error: any) {
    console.error("Failed to sign invoice:", error)
    return { success: false, error: error.message }
  }
}

export async function reviseInvoice(id: string, newItems?: any[]) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  try {
    const invoice = await prisma.invoice.findUnique({ 
      where: { id },
      include: { items: true, journalLines: { include: { journalEntry: true } } }
    })
    if (!invoice) throw new Error("Invoice not found")
    
    if (invoice.amountPaid > 0) {
      throw new Error("Cannot revise an invoice that has applied payments. Please issue a Credit Note.")
    }

    // Handle Ledger Reversals if it was already approved
    if (invoice.status === "APPROVED" && invoice.type === "TAX") {
      const { reverseJournalEntry } = await import("@/app/actions/accounting")
      const originalJournalEntry = invoice.journalLines[0]?.journalEntry
      if (originalJournalEntry) {
         try {
           await reverseJournalEntry(originalJournalEntry.id, new Date(), "Reversed due to Invoice Revision")
         } catch(e) {
           console.error("Failed to reverse journal entry:", e)
         }
      }
    }

    const sanitizedItems = newItems?.map(i => {
      const qty = Number(i.quantity) || 0
      const price = Number(i.unitPrice) || 0
      const itemTotal = i.total !== undefined && !isNaN(Number(i.total)) ? Number(i.total) : (qty * price)
      return {
        ...i,
        quantity: qty,
        unitPrice: price,
        total: itemTotal
      }
    }) || []

    const newAmount = sanitizedItems.reduce((sum, item) => sum + item.total, 0)
    const newVatAmount = sanitizedItems.reduce((sum, item) => sum + (item.total * 0.05), 0)
    const itemsToCreate = sanitizedItems.map(i => ({
      jobOrderItemId: i.jobOrderItemId,
      description: i.description,
      unit: i.unit,
      unitPrice: i.unitPrice,
      quantity: i.quantity,
      total: i.total
    }))

    const isInPlace = invoice.status === "DRAFT" || invoice.status === "NOT SIGNED"
    
    const newRevisionNumber = isInPlace ? invoice.revision : invoice.revision + 1
    const baseInvoiceNumber = invoice.invoiceNumber.split('-REV')[0]
    const newInvoiceNumber = isInPlace 
      ? invoice.invoiceNumber 
      : `${baseInvoiceNumber}-REV${newRevisionNumber}`

    const newInvoice = await prisma.$transaction(async (tx) => {
      if (isInPlace) {
        await tx.invoiceItem.deleteMany({ where: { invoiceId: id } })
        return await tx.invoice.update({
          where: { id },
          data: {
            amount: newAmount,
            vatAmount: newVatAmount,
            items: {
              create: itemsToCreate
            }
          }
        })
      } else {
        // Create new Revision
        const created = await tx.invoice.create({
          data: {
            invoiceNumber: newInvoiceNumber,
            revision: newRevisionNumber,
            type: invoice.type,
            jobOrderId: invoice.jobOrderId,
            quotationId: invoice.quotationId,
            deliveryOrderId: invoice.deliveryOrderId,
            amount: newAmount,
            vatAmount: newVatAmount,
            status: "DRAFT", // New revision starts as DRAFT
            paymentTerms: invoice.paymentTerms,
            deliveryTerms: invoice.deliveryTerms,
            dueDate: invoice.dueDate,
            items: {
              create: itemsToCreate
            }
          }
        })

        // Update old invoice status
        await tx.invoice.update({
          where: { id },
          data: { status: "REVISED" }
        })

        return created
      }
    })

    revalidatePath("/dashboard/invoices")
    revalidatePath(`/dashboard/invoices/${id}`)
    return { success: true, newInvoiceId: newInvoice.id }
  } catch (error: any) {
    console.error("Failed to revise invoice:", error)
    return { success: false, error: error.message }
  }
}

export async function issueCreditNote(invoiceId: string) {
  const { requireAdmin } = await import("@/lib/auth");
  await requireAdmin();

  const original = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { items: true }
  });

  if (!original) throw new Error("Original invoice not found");
  if (original.type === "CREDIT_NOTE") throw new Error("Cannot issue a credit note for a credit note");

  const yearStr = new Date().getFullYear().toString().slice(-2);

  let cn;
  let retries = 3;
  while (retries > 0) {
    try {
      const existingNotes = await prisma.invoice.findMany({
        where: { invoiceNumber: { startsWith: "RCC-CN-" + yearStr + "-" } },
        select: { invoiceNumber: true }
      });

      let maxSeq = 0;
      existingNotes.forEach(note => {
        const parts = note.invoiceNumber.split('-');
        if (parts.length >= 4) {
          const num = parseInt(parts[3], 10);
          if (!isNaN(num)) maxSeq = Math.max(maxSeq, num);
        }
      });
      const nextNum = maxSeq + 1;
      const cnNumber = "RCC-CN-" + yearStr + "-" + nextNum.toString().padStart(4, '0');

      cn = await prisma.invoice.create({
        data: {
          invoiceNumber: cnNumber,
          type: "CREDIT_NOTE",
          parentInvoiceId: original.id,
          jobOrderId: original.jobOrderId,
          quotationId: original.quotationId,
          deliveryOrderId: original.deliveryOrderId,
          amount: original.amount,
          vatAmount: original.vatAmount,
          status: "ISSUED",
          items: {
            create: original.items.map(item => ({
              jobOrderItemId: item.jobOrderItemId,
              description: item.description,
              unit: item.unit,
              unitPrice: item.unitPrice,
              quantity: item.quantity,
              total: item.total
            }))
          }
        }
      });
      break;
    } catch (e: any) {
      if (e.code === 'P2002' && e.meta?.target?.includes('invoiceNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique Credit Note number. Please try again.");
      } else {
        throw e;
      }
    }
  }

  if (!cn) throw new Error("Failed to create credit note")
  const { generateCreditNoteJournalEntry } = await import("@/app/actions/accounting");
  await generateCreditNoteJournalEntry(cn.id);

  revalidatePath("/dashboard/invoices");
  revalidatePath("/dashboard/invoices/" + original.id);
  
  return { success: true, creditNoteId: cn.id };
}
