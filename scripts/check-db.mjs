import { PrismaClient } from "@prisma/client"
import * as dotenv from "dotenv"
dotenv.config()

const prisma = new PrismaClient()

async function main() {
  console.log("\n🔍 Connected to:", process.env.DATABASE_URL?.replace(/:([^@]+)@/, ":****@"))

  const [
    clients, invoices, suppliers, accounts, journals, payments, vendorBills, pdcs, enquiries, quotations, jobOrders
  ] = await Promise.all([
    prisma.client.count(),
    prisma.invoice.count(),
    prisma.supplier.count(),
    prisma.ledgerAccount.count(),
    prisma.journalEntry.count(),
    prisma.paymentReceipt.count(),
    prisma.vendorBill.count(),
    prisma.paymentReceipt.count(),
    prisma.enquiry.count(),
    prisma.quotation.count(),
    prisma.jobOrder.count(),
  ])

  console.log("\n📊 Full Database Counts:")
  console.log(`  Clients:         ${clients}`)
  console.log(`  Enquiries:       ${enquiries}`)
  console.log(`  Quotations:      ${quotations}`)
  console.log(`  Job Orders:      ${jobOrders}`)
  console.log(`  Invoices:        ${invoices}`)
  console.log(`  Suppliers:       ${suppliers}`)
  console.log(`  Ledger Accounts: ${accounts}`)
  console.log(`  Journal Entries: ${journals}`)
  console.log(`  Payment Receipts:${payments}`)
  console.log(`  Vendor Bills:    ${vendorBills}`)

  // List all clients
  const allClients = await prisma.client.findMany({ select: { name: true, clientCode: true, createdAt: true }, orderBy: { createdAt: "asc" } })
  console.log("\n👥 All Clients:")
  allClients.forEach((c, i) => console.log(`  ${i+1}. ${c.name} (${c.clientCode}) — ${c.createdAt.toISOString().split("T")[0]}`))

  // List all invoices with amounts
  const allInvoices = await prisma.invoice.findMany({ select: { invoiceNumber: true, clientName: true, amount: true, status: true }, orderBy: { createdAt: "asc" }, take: 30 })
  console.log("\n🧾 Invoices (first 30):")
  allInvoices.forEach((inv, i) => console.log(`  ${i+1}. ${inv.invoiceNumber} | ${inv.clientName || "NO NAME"} | ${inv.status} | AED ${inv.amount}`))
}

main().catch(console.error).finally(() => prisma.$disconnect())
