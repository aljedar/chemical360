import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function audit1205Accounts() {
  console.log('🔍 Detailed Audit of 1205 Ledger Accounts & Client Records...')

  const accounts1205 = await prisma.ledgerAccount.findMany({
    where: {
      OR: [
        { accountNumber: { startsWith: '1205' } },
        { name: { contains: 'Total Solution', mode: 'insensitive' } }
      ]
    }
  })

  console.log('\n--- 1205 LEDGER ACCOUNTS IN COA ---')
  for (const acc of accounts1205) {
    const lines = await prisma.journalLine.findMany({
      where: { accountId: acc.id }
    })
    let totalDebit = 0
    let totalCredit = 0
    lines.forEach(l => {
      totalDebit += l.debit
      totalCredit += l.credit
    })
    console.log(`Account ID: ${acc.id} | Code: [${acc.accountNumber}] | Name: "${acc.name}" | Lines: ${lines.length} | Debit: ${totalDebit} | Credit: ${totalCredit} | Net Balance: ${totalDebit - totalCredit}`)
  }

  const clients = await prisma.client.findMany({
    where: {
      name: { contains: 'Total Solution', mode: 'insensitive' }
    }
  })

  console.log('\n--- CLIENT RECORDS IN DB ---')
  for (const c of clients) {
    console.log(`Client ID: ${c.id} | Code: "${c.clientCode}" | Name: "${c.name}"`)
  }

  console.log('\n--- ALL INVOICE JOURNAL LINES FOR TOTAL SOLUTION ---')
  const journalLines = await prisma.journalLine.findMany({
    where: {
      account: {
        name: { contains: 'Total Solution', mode: 'insensitive' }
      }
    },
    include: {
      account: true,
      journalEntry: true
    }
  })

  for (const jl of journalLines) {
    console.log(`Journal #${jl.journalEntry.reference} | Date: ${jl.journalEntry.date.toLocaleDateString()} | Acc Code: [${jl.account.accountNumber}] | Acc Name: ${jl.account.name} | Debit: ${jl.debit} | Credit: ${jl.credit}`)
  }
}

audit1205Accounts().finally(() => prisma.$disconnect())
