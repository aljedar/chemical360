import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const invoices = await prisma.invoice.findMany({
    select: { id: true, issuedAt: true, invoiceNumber: true }
  })

  let count = 0
  for (const inv of invoices) {
    if (!inv.issuedAt) continue
    const res = await prisma.journalEntry.updateMany({
      where: {
        sourceType: 'INVOICE',
        sourceId: inv.id
      },
      data: {
        date: inv.issuedAt
      }
    })
    count += res.count
  }

  console.log(`Synced dates for ${count} Sales Invoice journal entries.`)
}

main().finally(() => prisma.$disconnect())
