import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const bills = await prisma.vendorBill.findMany({
    select: { id: true, date: true, billNumber: true }
  })

  let count = 0
  for (const bill of bills) {
    const res = await prisma.journalEntry.updateMany({
      where: {
        sourceType: 'BILL',
        sourceId: bill.id
      },
      data: {
        date: bill.date
      }
    })
    count += res.count
  }

  console.log(`Synced date for ${count} Vendor Bill journal entries.`)
}

main().finally(() => prisma.$disconnect())
