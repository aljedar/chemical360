import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function auditPdc() {
  console.log('=== AUDITING TOTAL SOLUTION INVOICES & CHEQUES ===')

  // 1. Invoices for Total Solution
  const invoices = await prisma.invoice.findMany({
    where: { clientName: { contains: 'Total Solution', mode: 'insensitive' } }
  })
  console.log('Invoices:')
  invoices.forEach(i => {
    console.log(`  • [${i.id}] Number: ${i.invoiceNumber} | Amount: ${i.amount} | Paid: ${i.amountPaid} | Status: ${i.status}`)
  })

  // 2. Payments / Cheques for Total Solution
  const payments = await prisma.payment.findMany({
    where: { clientName: { contains: 'Total Solution', mode: 'insensitive' } }
  })
  console.log('\nPayments:')
  payments.forEach((p: any) => {
    console.log(`  • [${p.id}] Ref: ${p.reference} | Amount: ${p.amount} | Status: ${p.status} | InvoiceId: ${p.invoiceId}`)
  })

  // 3. PDC Journal Entries
  const pdcAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12030001' },
    include: {
      journalLines: {
        include: { journalEntry: true }
      }
    }
  })
  console.log('\nPDC Account 12030001 Journal Lines:')
  pdcAcc?.journalLines.forEach((l: any) => {
    console.log(`  • [Entry #${l.journalEntry.journalNumber}] Date: ${l.journalEntry.date.toISOString().slice(0,10)} | Status: ${l.journalEntry.status} | Debit: ${l.debit} | Credit: ${l.credit} | Description: ${l.journalEntry.description}`)
  })
}

auditPdc().finally(() => prisma.$disconnect())
