import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const pdcAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1203' } }
  })
  const vatAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1208' } }
  })

  if (pdcAcc && vatAcc) {
    const updated = await prisma.journalLine.updateMany({
      where: {
        accountId: pdcAcc.id,
        description: { contains: 'VAT Input' }
      },
      data: {
        accountId: vatAcc.id
      }
    })
    console.log(`Migrated ${updated.count} VAT Input lines from PDC Received to VAT RECEIVABLE.`)
  } else {
    console.log('Accounts not found:', { pdcAcc: !!pdcAcc, vatAcc: !!vatAcc })
  }
}

main().finally(() => prisma.$disconnect())
