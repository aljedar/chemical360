import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function auditCashLines() {
  console.log('--- AUDITING CASH ACCOUNT JOURNAL LINES ---')

  const cashAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '1201' },
    include: {
      journalLines: {
        include: { journalEntry: { include: { paymentReceipt: true } } }
      }
    }
  })

  if (cashAcc) {
    console.log(`Account ${cashAcc.accountNumber} (${cashAcc.name}) has ${cashAcc.journalLines.length} lines:`)
    for (const l of cashAcc.journalLines) {
      console.log(`   Line ID: ${l.id} | Debit: ${l.debit} | Credit: ${l.credit} | Ref: "${l.journalEntry.reference}" | Desc: "${l.description}"`)
      if (l.journalEntry.paymentReceipt) {
        console.log(`      PaymentReceipt ID: ${l.journalEntry.paymentReceipt.id} | Mode: ${l.journalEntry.paymentReceipt.paymentMode}`)
      }
    }
  }
}

auditCashLines().finally(() => prisma.$disconnect())
