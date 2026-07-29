import { prisma } from "@/lib/prisma"
import { logActivity } from "./audit-service"
import { getNextSequenceValue } from "@/lib/sequences"

export async function approveQuotation(quotationId: string, approvedBy: string) {
  // 1. Fetch Quotation
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: {
      enquiry: true,
      quotationItems: true,
    },
  })

  if (!quotation) {
    throw new Error("Quotation not found")
  }

  if (quotation.status === "APPROVED") {
    throw new Error("Quotation is already approved")
  }

  // 2. Update Quotation
  const updatedQuotation = await prisma.quotation.update({
    where: { id: quotationId },
    data: {
      status: "APPROVED",
      finalStatus: "APPROVED",
      approvedBy,
      updatedAt: new Date(),
    },
  })

  // Log activity
  await logActivity({
    entityType: "QUOTATION",
    entityId: quotation.id,
    action: "STATUS_CHANGE",
    previousState: quotation.status,
    newState: "APPROVED",
    userName: approvedBy,
    comments: "Quotation approved, triggering auto-generation of Job Order and Proforma Invoice.",
  })

  // 3. Auto-generate Job Order
  const joNumber = "JO-" + Date.now().toString().slice(-6)
  const totalQuotationPrice = quotation.quotationItems.reduce((acc, item) => acc + (item.unitPrice * item.qty), 0)

  const jobOrder = await prisma.jobOrder.create({
    data: {
      jobOrderNumber: joNumber,
      clientId: quotation.enquiry.clientId,
      quotationId: quotation.id,
      status: "OPEN",
      totalPrice: totalQuotationPrice,
    },
  })

  await logActivity({
    entityType: "JOB_ORDER",
    entityId: jobOrder.id,
    action: "AUTO_GENERATED",
    newState: "OPEN",
    userName: "SYSTEM",
    comments: `Auto-generated from approved Quotation ${quotation.quotationNumber || quotation.id}`,
  })

  // 4. Auto-generate Proforma Invoice
  const invoiceNumber = await getNextSequenceValue("PROFORMA_INVOICE")
  const vatAmount = totalQuotationPrice * 0.05 // Assuming 5% standard VAT

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber: invoiceNumber,
      type: "PROFORMA",
      quotationId: quotation.id,
      jobOrderId: jobOrder.id,
      amount: totalQuotationPrice,
      vatAmount: vatAmount,
      status: "DRAFT",
    },
  })

  await logActivity({
    entityType: "INVOICE",
    entityId: invoice.id,
    action: "AUTO_GENERATED",
    newState: "DRAFT",
    userName: "SYSTEM",
    comments: `Auto-generated Proforma Invoice from approved Quotation ${quotation.quotationNumber || quotation.id}`,
  })

  return { success: true, updatedQuotation, jobOrder, invoice }
}
