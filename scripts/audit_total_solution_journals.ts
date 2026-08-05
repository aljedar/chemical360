import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function auditTotalSolutionJournals() {
  console.log('🔍 Auditing General Ledger Journal Entries for Total Solution Industries LLC...')

  const invoices = await prisma.invoice.findMany({
    where: {
      clientName: { contains: 'Total Solution', mode: 'insensitive' }
    },
    include: {
      journalLines: {
        include: {
          account: true,
          journalEntry: true
        }
      }
    }
  })

  for (const inv of invoices) {
    console.log(`\n📄 Invoice #${inv.invoiceNumber} (${inv.type}) - Status: ${inv.status} - Amount: AED ${inv.amount}`)
    
    // Find Journal Entry by reference
    const journal = await prisma.journalEntry.findFirst({
      where: { reference: inv.invoiceNumber },
      include: {
        lines: {
          include: { account: true }
        }
      }
    })

    if (journal) {
      console.log(`  ✅ General Ledger Journal Entry #${journal.reference} (Status: ${journal.status}, Date: ${journal.date.toLocaleDateString()})`)
      for (const line of journal.lines) {
        console.log(`     • [${line.account.accountNumber}] ${line.account.name} | Debit: AED ${line.debit} | Credit: AED ${line.credit}`)
      }
    } else {
      console.log(`  ⚠️ No Journal Entry found for Invoice #${inv.invoiceNumber}! Generating now...`)
      const { generateInvoiceJournalEntry } = await import('../src/app/actions/accounting')
      const created = await generateInvoiceJournalEntry(inv.id)
      if (created) {
        console.log(`  ✅ GENERATED Journal Entry #${created.reference}`)
      } else {
        console.log(`  ❌ Failed to generate journal entry for #${inv.invoiceNumber}`)
      }
    }
  }
}

auditTotalSolutionJournals().finally(() => prisma.$disconnect())
