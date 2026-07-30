import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixVendorPaymentJournals() {
  console.log('🚀 Auditing & Repairing ALL Vendor Payment Journal Entries...')

  const payments = await prisma.vendorPayment.findMany({
    include: {
      bill: { include: { supplier: true } },
      journalEntry: { include: { lines: { include: { account: true } } } }
    }
  })

  console.log(`Found ${payments.length} Vendor Payments in database:`)

  let repairedCount = 0

  for (const pay of payments) {
    if (!pay.bill) continue
    const vendorName = pay.bill.vendorName || pay.bill.supplier?.name
    if (!vendorName) continue

    // Find matching AP account under Creditors (2100x) for this vendor
    const matchingAp = await prisma.ledgerAccount.findFirst({
      where: {
        parentId: { not: null },
        type: 'LIABILITY',
        isActive: true,
        OR: [
          { name: { equals: vendorName, mode: 'insensitive' } },
          { name: { contains: vendorName, mode: 'insensitive' } }
        ]
      }
    })

    if (matchingAp && pay.journalEntry) {
      // Find AP debit line
      const drLine = pay.journalEntry.lines.find(l => l.debit > 0)
      if (drLine) {
        const isWrongAccount = drLine.accountId !== matchingAp.id
        const isContactMissing = !drLine.contactId && pay.bill.supplierId

        if (isWrongAccount || isContactMissing) {
          repairedCount++
          console.log(`  ✅ REPAIRED Payment [${pay.paymentNumber || pay.id}] for '${vendorName}': Reassigned DR line from [${drLine.account?.accountNumber}] ${drLine.account?.name} to [${matchingAp.accountNumber}] ${matchingAp.name} (Amount: ${drLine.debit})`)

          await prisma.journalLine.update({
            where: { id: drLine.id },
            data: {
              accountId: matchingAp.id,
              contactId: pay.bill.supplierId || drLine.contactId || undefined,
              description: `AP cleared — ${pay.bill.billNumber} (${vendorName})`
            }
          })
        } else {
          console.log(`  OK Payment [${pay.paymentNumber || pay.id}] for '${vendorName}': DR line correctly on [${matchingAp.accountNumber}] ${matchingAp.name}`)
        }
      }
    }
  }

  console.log(`\n✓ Swept ${payments.length} total Vendor Payments. Repaired ${repairedCount} misattributed payment journal lines.`)

  // Final verification of Rockany Industries LLC subledger balance
  console.log('\n--- Final Verification for Rockany Industries LLC Ledger ---')
  const rockanyAccount = await prisma.ledgerAccount.findFirst({ where: { accountNumber: '21000006' } })
  if (rockanyAccount) {
    const lines = await prisma.journalLine.findMany({
      where: { accountId: rockanyAccount.id, journalEntry: { status: 'POSTED' } },
      include: { journalEntry: true }
    })
    console.log(`Posted lines on [21000006] Rockany Industries LLC (${lines.length}):`)
    let totalDebit = 0
    let totalCredit = 0
    for (const l of lines) {
      totalDebit += l.debit
      totalCredit += l.credit
      console.log(`  - Ref: ${l.journalEntry.reference} | DR ${l.debit} / CR ${l.credit} | Description: ${l.description}`)
    }
    console.log(`  TOTAL DEBIT: ${totalDebit} | TOTAL CREDIT: ${totalCredit} | NET BALANCE: ${totalCredit - totalDebit}`)
  }
}

fixVendorPaymentJournals().finally(() => prisma.$disconnect())
