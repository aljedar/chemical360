import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixInvoiceJournalsClientLedger() {
  console.log('Fixing Invoice Journal Entries Client Ledger Account…')

  const totalSolutionAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12050005' }
  })
  const emileAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12050001' }
  })

  if (!totalSolutionAcc || !emileAcc) {
    console.error('Accounts not found!')
    return
  }

  // Update journal line pointing to 12050001 for JSF/TINV/26/001 to point to 12050005
  const updatedLines = await prisma.journalLine.updateMany({
    where: {
      accountId: emileAcc.id,
      journalEntry: {
        reference: { in: ['JSF/TINV/26/001', 'JSF/TINV/26/0001'] }
      }
    },
    data: {
      accountId: totalSolutionAcc.id
    }
  })

  console.log(`  ✓ Updated ${updatedLines.count} journal line(s) from 12050001 to 12050005 (Total Solution Industries LLC)`)
}

fixInvoiceJournalsClientLedger().finally(() => prisma.$disconnect())
