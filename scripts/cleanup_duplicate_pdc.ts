import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupDuplicatePdcAccounts() {
  console.log('Cleaning up duplicate PDC Received accounts (12030002 & 12030003)…')

  const dupes = await prisma.ledgerAccount.findMany({
    where: { accountNumber: { in: ['12030002', '12030003'] } },
    include: { journalLines: true }
  })

  for (const acc of dupes) {
    if (acc.journalLines.length === 0) {
      await prisma.ledgerAccount.delete({ where: { id: acc.id } })
      console.log(`  ✓ Deleted empty duplicate account ${acc.accountNumber}`)
    } else {
      await prisma.ledgerAccount.update({ where: { id: acc.id }, data: { isActive: false } })
      console.log(`  ✓ Deactivated duplicate account ${acc.accountNumber}`)
    }
  }
}

cleanupDuplicatePdcAccounts().finally(() => prisma.$disconnect())
