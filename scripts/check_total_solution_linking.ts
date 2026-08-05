import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkTotalSolutionLinking() {
  console.log('🔍 Checking Client & Customer AR Ledger Account Link for Total Solution Industrial LLC...')

  const client = await prisma.client.findFirst({
    where: {
      name: { contains: 'Total Solution', mode: 'insensitive' }
    },
    include: {
      jobOrders: {
        include: {
          invoices: true
        }
      }
    }
  })

  if (!client) {
    console.log('❌ Client Total Solution not found!')
    return
  }

  console.log(`✅ Found Client: ${client.name} (ID: ${client.id}, Code: ${client.clientCode})`)

  // Check matching LedgerAccount
  const arAccount = await prisma.ledgerAccount.findFirst({
    where: {
      OR: [
        { name: { contains: 'Total Solution', mode: 'insensitive' } },
        { accountNumber: client.clientCode || '12050004' }
      ]
    }
  })

  if (arAccount) {
    console.log(`✅ Found Linked AR Ledger Account: [${arAccount.accountNumber}] ${arAccount.name} (ID: ${arAccount.id})`)
  } else {
    console.log('⚠️ Ledger Account under 1205 not found for Total Solution')
  }

  // Fetch all invoices for Total Solution
  const invoices = await prisma.invoice.findMany({
    where: {
      OR: [
        { clientName: { contains: 'Total Solution', mode: 'insensitive' } },
        { jobOrder: { clientId: client.id } }
      ]
    }
  })

  console.log(`\n📋 Invoices for ${client.name}: ${invoices.length} invoices found`)
  for (const inv of invoices) {
    console.log(`  • Invoice #${inv.invoiceNumber} | Type: ${inv.type} | Amount: ${inv.amount} | Paid: ${inv.amountPaid} | Status: ${inv.status}`)
  }

  // Fetch payments linked via invoice
  const payments = await prisma.paymentReceipt.findMany({
    where: {
      invoice: {
        OR: [
          { clientName: { contains: 'Total Solution', mode: 'insensitive' } },
          { jobOrder: { clientId: client.id } }
        ]
      }
    },
    include: { invoice: true }
  })

  console.log(`\n💳 Payment Receipts for ${client.name}: ${payments.length} payments found`)
  for (const p of payments) {
    console.log(`  • Payment #${p.receiptNumber} | Date: ${p.date} | Amount: ${p.amount}`)
  }
}

checkTotalSolutionLinking().finally(() => prisma.$disconnect())
