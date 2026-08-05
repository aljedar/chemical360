import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function auditVatLines() {
  console.log('--- AUDITING VAT JOURNAL LINES ---')

  const vatLines = await prisma.journalLine.findMany({
    where: {
      OR: [
        { account: { accountNumber: { startsWith: '1208' } } },
        { account: { accountNumber: { startsWith: '2909' } } }
      ]
    },
    include: { account: true, journalEntry: true }
  })

  console.log(`Found ${vatLines.length} VAT lines total:`)
  for (const l of vatLines) {
    console.log(`Line ID: ${l.id} | Account: ${l.account.accountNumber} (${l.account.name}) | Debit: ${l.debit} | Credit: ${l.credit} | Ref: "${l.journalEntry.reference}" | Desc: "${l.description}"`)
  }
}

auditVatLines().finally(() => prisma.$disconnect())
