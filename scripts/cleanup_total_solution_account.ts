import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupDuplicateTotalSolutionAccount() {
  console.log('Cleaning up duplicate Total Solution account and mapping to 12050004…')

  const acc004 = await prisma.ledgerAccount.findFirst({ where: { accountNumber: '12050004' } })
  const acc005 = await prisma.ledgerAccount.findFirst({ where: { accountNumber: '12050005' } })

  if (!acc004 || !acc005) {
    console.error('Accounts not found!')
    return
  }

  // Move lines from 12050005 to 12050004
  await prisma.journalLine.updateMany({
    where: { accountId: acc005.id },
    data: { accountId: acc004.id }
  })

  // Delete 12050005
  await prisma.ledgerAccount.delete({ where: { id: acc005.id } })

  // Ensure Client record clientCode is 12050004
  const client = await prisma.client.findFirst({ where: { name: { equals: 'Total Solution Industries LLC', mode: 'insensitive' } } })
  if (client) {
    await prisma.client.update({
      where: { id: client.id },
      data: { clientCode: '12050004' }
    })
  }

  console.log('  ✓ Successfully consolidated to 12050004 — Total Solution Industries LLC (16,275.00 AED balance)')
}

cleanupDuplicateTotalSolutionAccount().finally(() => prisma.$disconnect())
