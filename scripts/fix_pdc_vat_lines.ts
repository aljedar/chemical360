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

  console.log('PDC Account ID:', pdcAcc?.id)
  console.log('VAT Account ID:', vatAcc?.id)

  if (pdcAcc && vatAcc) {
    const linesOnPdc = await prisma.journalLine.findMany({
      where: { accountId: pdcAcc.id },
      include: { journalEntry: true }
    })
    console.log(`Found ${linesOnPdc.length} lines on PDC Received:`)
    for (const l of linesOnPdc) {
      console.log(`Line ID: ${l.id}, Debit: ${l.debit}, Credit: ${l.credit}, Desc: "${l.description}", Entry Desc: "${l.journalEntry.description}"`)
    }

    const updated = await prisma.journalLine.updateMany({
      where: {
        accountId: pdcAcc.id,
        debit: { gt: 0 }
      },
      data: {
        accountId: vatAcc.id
      }
    })
    console.log(`Moved ${updated.count} lines to VAT RECEIVABLE.`)
  }
}

main().finally(() => prisma.$disconnect())
