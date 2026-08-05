import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkInvoices() {
  const invoices = await prisma.invoice.findMany({
    select: { id: true, invoiceNumber: true, type: true }
  })
  console.log('ALL INVOICES IN DATABASE:')
  for (const inv of invoices) {
    console.log(`  ID: ${inv.id} | Number: "${inv.invoiceNumber}" | Type: ${inv.type}`)
  }
}

checkInvoices().finally(() => prisma.$disconnect())
