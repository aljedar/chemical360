import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('--- Fixing Bank Accounts in Database ---')

  // 1. Update subType for real bank accounts
  const b1 = await prisma.ledgerAccount.updateMany({
    where: { accountNumber: { in: ['12020001', '12020002'] } },
    data: { subType: 'BANK' }
  })
  console.log(`✓ Updated subType to BANK for ${b1.count} bank accounts (12020001, 12020002)`)

  // 2. Update subType for cash account
  const c1 = await prisma.ledgerAccount.updateMany({
    where: { accountNumber: { in: ['1201', '12010004'] } },
    data: { subType: 'CASH' }
  })
  console.log(`✓ Updated subType to CASH for ${c1.count} cash accounts`)

  // 3. Delete empty duplicate RAK BANK account 12020003
  const dupe = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12020003' },
    include: { journalLines: true }
  })

  if (dupe) {
    if (dupe.journalLines.length === 0) {
      await prisma.ledgerAccount.delete({ where: { id: dupe.id } })
      console.log(`✓ Deleted empty duplicate account 12020003 (${dupe.name})`)
    } else {
      await prisma.ledgerAccount.update({ where: { id: dupe.id }, data: { isActive: false } })
      console.log(`✓ Deactivated duplicate account 12020003 (${dupe.name})`)
    }
  } else {
    console.log('✓ Duplicate account 12020003 not found or already deleted')
  }
}

main().finally(() => prisma.$disconnect())
