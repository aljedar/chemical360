import { prisma } from "../src/lib/prisma"
import * as fs from "fs"
import * as path from "path"

async function cleanupDummyPayments() {
  console.log("=== Starting Dummy Payments Cleanup ===")

  // 1. Fetch current PaymentReceipts and VendorPayments
  const paymentReceipts = await prisma.paymentReceipt.findMany({
    include: {
      customerTransactions: true,
      journalEntry: { include: { lines: true } },
      invoice: true,
    },
  })

  const vendorPayments = await prisma.vendorPayment.findMany({
    include: {
      journalEntry: { include: { lines: true } },
      bill: true,
    },
  })

  console.log(`Found ${paymentReceipts.length} Payment Receipts and ${vendorPayments.length} Vendor Payments.`)

  // 2. Save backup
  const backupData = {
    timestamp: new Date().toISOString(),
    paymentReceipts,
    vendorPayments,
  }
  const backupPath = path.join(__dirname, "backup_payments_before_cleanup.json")
  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2))
  console.log(`Backup saved to ${backupPath}`)

  // 3. Collect IDs
  const prJournalEntryIds = paymentReceipts.map((p) => p.journalEntryId).filter(Boolean) as string[]
  const vpJournalEntryIds = vendorPayments.map((v) => v.journalEntryId).filter(Boolean) as string[]

  const invoiceIds = paymentReceipts.map((p) => p.invoiceId).filter(Boolean) as string[]
  const billIds = vendorPayments.map((v) => v.billId).filter(Boolean) as string[]

  // 4. Execute atomic transaction with extended timeout
  await prisma.$transaction(
    async (tx) => {
      // A. Delete customer transactions linked to these payments
      const ctDel = await tx.customerTransaction.deleteMany({
        where: {
          paymentId: { in: paymentReceipts.map((p) => p.id) },
        },
      })
      console.log(`Deleted ${ctDel.count} Customer Transactions.`)

      // B. Delete Payment Receipts
      const prDel = await tx.paymentReceipt.deleteMany({
        where: {
          id: { in: paymentReceipts.map((p) => p.id) },
        },
      })
      console.log(`Deleted ${prDel.count} Payment Receipts.`)

      // C. Delete Vendor Payments
      const vpDel = await tx.vendorPayment.deleteMany({
        where: {
          id: { in: vendorPayments.map((v) => v.id) },
        },
      })
      console.log(`Deleted ${vpDel.count} Vendor Payments.`)

      // D. Delete Journal Lines and Journal Entries for Payment Receipts
      if (prJournalEntryIds.length > 0) {
        await tx.journalLine.deleteMany({
          where: { journalEntryId: { in: prJournalEntryIds } },
        })
        const jePrDel = await tx.journalEntry.deleteMany({
          where: { id: { in: prJournalEntryIds } },
        })
        console.log(`Deleted ${jePrDel.count} Journal Entries for Payment Receipts.`)
      }

      // E. Delete Journal Lines and Journal Entries for Vendor Payments
      if (vpJournalEntryIds.length > 0) {
        await tx.journalLine.deleteMany({
          where: { journalEntryId: { in: vpJournalEntryIds } },
        })
        const jeVpDel = await tx.journalEntry.deleteMany({
          where: { id: { in: vpJournalEntryIds } },
        })
        console.log(`Deleted ${jeVpDel.count} Journal Entries for Vendor Payments.`)
      }

      // F. Reset Invoices amountPaid and status
      if (invoiceIds.length > 0) {
        const invRes = await tx.invoice.updateMany({
          where: { id: { in: invoiceIds } },
          data: {
            amountPaid: 0,
            status: "ISSUED",
          },
        })
        console.log(`Reset ${invRes.count} Invoices to amountPaid: 0, status: ISSUED.`)
      }

      // G. Reset Vendor Bills amountPaid and status
      if (billIds.length > 0) {
        const billRes = await tx.vendorBill.updateMany({
          where: { id: { in: billIds } },
          data: {
            amountPaid: 0,
            status: "POSTED",
          },
        })
        console.log(`Reset ${billRes.count} Vendor Bills to amountPaid: 0, status: POSTED.`)
      }

      // H. Reset sequence counters
      await tx.sequenceConfig.updateMany({
        where: { key: "CUSTOMER_RECEIPT" },
        data: { currentValue: 0 },
      })
      await tx.sequenceConfig.updateMany({
        where: { key: "VENDOR_PAYMENT" },
        data: { currentValue: 0 },
      })
      console.log("Reset CUSTOMER_RECEIPT and VENDOR_PAYMENT sequence counters to 0.")
    },
    {
      maxWait: 30000,
      timeout: 120000,
    }
  )

  console.log("=== Cleanup Completed Successfully ===")
}

cleanupDummyPayments()
  .catch((e) => {
    console.error("Cleanup error:", e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
