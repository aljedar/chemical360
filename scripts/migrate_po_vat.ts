import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function migrateExistingPoVatLines() {
  console.log('Migrating existing Purchase Bill/Order VAT lines to 29090005…')

  const targetVatAcc = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '29090005' }
  })

  if (!targetVatAcc) {
    console.error('Account 29090005 (VAT PURCHASE) not found in Chart of Accounts!')
    return
  }

  // Move all VAT lines under 1208 to 29090005
  const updatedLines = await prisma.journalLine.updateMany({
    where: {
      account: { accountNumber: { startsWith: '1208' } }
    },
    data: {
      accountId: targetVatAcc.id
    }
  })

  console.log(`  ✓ Successfully migrated ${updatedLines.count} line(s) to 29090005 (VAT PURCHASE / INPUT REC)`)
}

migrateExistingPoVatLines().finally(() => prisma.$disconnect())
