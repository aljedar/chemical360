import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function syncClientCodesWithLedger() {
  console.log('Syncing Client Codes with Ledger Accounts…')

  const clients = await prisma.client.findMany({ where: { isDeleted: false } })

  for (const client of clients) {
    const matchingLedger = await prisma.ledgerAccount.findFirst({
      where: {
        accountNumber: { startsWith: '1205' },
        parentId: { not: null },
        name: { equals: client.name, mode: 'insensitive' }
      }
    })

    if (matchingLedger) {
      await prisma.client.update({
        where: { id: client.id },
        data: { clientCode: matchingLedger.accountNumber }
      })
      console.log(`  ✓ Updated Client "${client.name}" clientCode -> ${matchingLedger.accountNumber}`)
    }
  }
}

syncClientCodesWithLedger().finally(() => prisma.$disconnect())
