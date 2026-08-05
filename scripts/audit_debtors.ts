import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function auditDebtorsAccounts() {
  console.log('--- AUDITING DEBTOR ACCOUNTS & JOURNALS ---')

  const debtorAccounts = await prisma.ledgerAccount.findMany({
    where: { accountNumber: { startsWith: '1205' } },
    include: { journalLines: { include: { journalEntry: true } } }
  })

  for (const acc of debtorAccounts) {
    console.log(`Account ID: ${acc.id} | Code: ${acc.accountNumber} | Name: "${acc.name}"`)
    for (const l of acc.journalLines) {
      console.log(`   Line ID: ${l.id} | Debit: ${l.debit} | Credit: ${l.credit} | Description: "${l.description}" | Ref: "${l.journalEntry.reference}"`)
    }
  }
}

auditDebtorsAccounts().finally(() => prisma.$disconnect())
