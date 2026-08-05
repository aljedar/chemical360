import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixActiveStatus() {
  console.log('🚀 Restoring isActive = true for 12050004 Total Solution Industries LLC...')

  const updated = await prisma.ledgerAccount.update({
    where: { accountNumber: '12050004' },
    data: { isActive: true }
  })

  console.log(`✅ Successfully updated [${updated.accountNumber}] ${updated.name} to isActive = true!`)
}

fixActiveStatus().finally(() => prisma.$disconnect())
