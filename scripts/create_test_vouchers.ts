import { prisma } from "../src/lib/prisma"
import { getNextSequenceValue } from "../src/lib/sequences"

async function createTestVouchers() {
  console.log("=== Creating Test Vouchers ===")

  // 1. Fetch Tax Invoice JSF/TINV/26/003 and RAK Bank account
  const invoice = await prisma.invoice.findFirst({
    where: { invoiceNumber: "JSF/TINV/26/003" },
    include: {
      items: true,
      jobOrder: { include: { quotation: { include: { enquiry: true } } } },
      quotation: { include: { enquiry: true } },
    },
  })

  if (!invoice) throw new Error("Invoice JSF/TINV/26/003 not found")

  const bankAccount = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "12020001" }, // RAK Bank
  })
  if (!bankAccount) throw new Error("RAK Bank account not found")

  const arAccount = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "12050004" }, // Total Solution Industries LLC
  }) || await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "Receivable", mode: "insensitive" } },
  })
  if (!arAccount) throw new Error("AR account not found")

  // Client ID
  const clientId =
    invoice.jobOrder?.quotation?.enquiry?.clientId ||
    invoice.quotation?.enquiry?.clientId ||
    invoice.jobOrder?.clientId ||
    null

  // ── 1. Create Receipt Voucher ────────────────────────────────────────────
  const receiptNumber = await getNextSequenceValue("CUSTOMER_RECEIPT")
  const receiptAmount = 24412.5
  const receiptDate = new Date("2025-10-08")
  const chequeDueDate = new Date("2025-10-07")

  // Journal Entry for Receipt
  const receiptJournal = await prisma.journalEntry.create({
    data: {
      date: receiptDate,
      description: `Payment Received: ${invoice.invoiceNumber} — 001538`,
      reference: `RCPT-${invoice.invoiceNumber}`,
      sourceType: "PAYMENT",
      sourceId: invoice.id,
      status: "POSTED",
      lines: {
        create: [
          {
            accountId: bankAccount.id, // DR RAK Bank
            debit: receiptAmount,
            credit: 0,
            description: `Cheque — ${invoice.invoiceNumber}`,
            invoiceId: invoice.id,
          },
          {
            accountId: arAccount.id, // CR Debtors
            debit: 0,
            credit: receiptAmount,
            description: `AR cleared — ${invoice.invoiceNumber}`,
            invoiceId: invoice.id,
            contactId: clientId ?? undefined,
          },
        ],
      },
    },
  })

  const receipt = await prisma.paymentReceipt.create({
    data: {
      receiptNumber,
      date: receiptDate,
      amount: receiptAmount,
      reference: "001538",
      paymentMode: "CHEQUE",
      dueDate: chequeDueDate,
      notes: "100 % upon delivery",
      chequeStatus: "CLEARED",
      invoiceId: invoice.id,
      accountId: bankAccount.id,
      journalEntryId: receiptJournal.id,
    },
  })

  // Update Invoice
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      amountPaid: receiptAmount,
      status: "PAID",
    },
  })

  // Customer Transaction
  if (clientId) {
    await prisma.customerTransaction.create({
      data: {
        clientId,
        type: "PAYMENT",
        reference: receiptNumber,
        description: `Payment received — ${invoice.invoiceNumber}`,
        amount: receiptAmount,
        invoiceId: invoice.id,
        paymentId: receipt.id,
        journalEntryId: receiptJournal.id,
        date: receiptDate,
      },
    })
  }

  console.log(`Created Receipt Voucher: ${receipt.receiptNumber} (ID: ${receipt.id})`)

  // ── 2. Create Payment Voucher ────────────────────────────────────────────
  const bill = await prisma.vendorBill.findFirst({
    where: { billNumber: "21017" },
    include: { supplier: true },
  })

  if (!bill) throw new Error("Vendor Bill 21017 not found")

  // Find AP account
  const apAccount =
    (await prisma.ledgerAccount.findFirst({
      where: {
        type: "LIABILITY",
        OR: [
          { name: { contains: "Al Jedar", mode: "insensitive" } },
          { name: { contains: "Payable", mode: "insensitive" } },
        ],
      },
    })) || (await prisma.ledgerAccount.findFirst({ where: { accountNumber: { startsWith: "2100" } } }))

  if (!apAccount) throw new Error("AP account not found")

  const paymentNumber = await getNextSequenceValue("VENDOR_PAYMENT")
  const paymentAmount = 24412.5
  const paymentDate = new Date("2025-10-08")

  // Journal Entry for Vendor Payment
  const paymentJournal = await prisma.journalEntry.create({
    data: {
      date: paymentDate,
      description: `Vendor Payment: ${bill.vendorName} — ${bill.billNumber} · 001538`,
      reference: `VPAY-${bill.billNumber}`,
      sourceType: "PAYMENT",
      sourceId: bill.id,
      status: "POSTED",
      lines: {
        create: [
          {
            accountId: apAccount.id, // DR AP
            debit: paymentAmount,
            credit: 0,
            description: `Payment to ${bill.vendorName} — ${bill.billNumber}`,
            billId: bill.id,
          },
          {
            accountId: bankAccount.id, // CR RAK Bank
            debit: 0,
            credit: paymentAmount,
            description: `Payment to ${bill.vendorName} — ${bill.billNumber}`,
            billId: bill.id,
          },
        ],
      },
    },
  })

  const vendorPayment = await prisma.vendorPayment.create({
    data: {
      paymentNumber,
      date: paymentDate,
      amount: paymentAmount,
      reference: "001538",
      paymentMode: "CHEQUE",
      dueDate: chequeDueDate,
      notes: "50 % upon delivery",
      chequeStatus: "CLEARED",
      billId: bill.id,
      accountId: bankAccount.id,
      journalEntryId: paymentJournal.id,
    },
  })

  // Update Bill
  await prisma.vendorBill.update({
    where: { id: bill.id },
    data: {
      amountPaid: paymentAmount,
      status: "PARTIAL",
    },
  })

  console.log(`Created Vendor Payment Voucher: ${vendorPayment.paymentNumber} (ID: ${vendorPayment.id})`)
  console.log("=== Test Vouchers Created Successfully ===")
}

createTestVouchers()
  .catch((e) => {
    console.error("Error creating test vouchers:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
