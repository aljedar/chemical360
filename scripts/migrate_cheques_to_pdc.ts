import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function migrateMistakenCashPaymentsToPdc() {
  console.log('Migrating cheque payment receipts currently posted to CASH to PDC Received account…')

  const cashAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '1201' }
  })
  const pdcAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12030001' }
  })

  if (!cashAcc || !pdcAcc) {
    console.error('Cash or PDC Received account not found in Chart of Accounts!')
    return
  }

  // Update journal lines on Cash account that have Cheque description
  const updatedLines = await prisma.journalLine.updateMany({
    where: {
      accountId: cashAcc.id,
      description: { contains: 'Cheque', mode: 'insensitive' }
    },
    data: {
      accountId: pdcAcc.id
    }
  })

  console.log(`  ✓ Successfully moved ${updatedLines.count} cheque line(s) from Cash (1201) to PDC Received (12030001)!`)
}

migrateMistakenCashPaymentsToPdc().finally(() => prisma.$disconnect())
