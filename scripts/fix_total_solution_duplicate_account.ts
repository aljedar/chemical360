import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixTotalSolutionDuplicateAccount() {
  console.log('🚀 Cleaning up duplicate AR account for Total Solution Industries LLC...')

  // 1. Update clientCode for Total Solution to 12050004
  const client = await prisma.client.findFirst({
    where: { name: { contains: 'Total Solution', mode: 'insensitive' } }
  })

  if (client) {
    await prisma.client.update({
      where: { id: client.id },
      data: { clientCode: '12050004' }
    })
    console.log(`✅ Updated Client ${client.name} clientCode to "12050004"`)
  }

  // 2. Delete duplicate 12050005 empty account
  const dupAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12050005' }
  })

  if (dupAcc) {
    const linesCount = await prisma.journalLine.count({
      where: { accountId: dupAcc.id }
    })
    if (linesCount === 0) {
      await prisma.ledgerAccount.delete({
        where: { id: dupAcc.id }
      })
      console.log(`✅ Successfully DELETED duplicate empty Account [12050005] ${dupAcc.name}`)
    } else {
      console.log(`⚠️ Account 12050005 has ${linesCount} lines, skipping deletion`)
    }
  }

  // 3. Verify real Account 12050004
  const realAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12050004' },
    include: {
      journalLines: {
        where: { journalEntry: { status: 'POSTED' } }
      }
    }
  })

  if (realAcc) {
    let debit = 0
    let credit = 0
    realAcc.journalLines.forEach(l => {
      debit += l.debit
      credit += l.credit
    })
    console.log(`✅ Verified Primary Account [${realAcc.accountNumber}] ${realAcc.name}: Debit=${debit}, Credit=${credit}, Net Balance=${debit - credit}`)
  }
}

fixTotalSolutionDuplicateAccount().finally(() => prisma.$disconnect())
