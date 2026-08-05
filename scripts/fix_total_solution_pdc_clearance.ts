import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixPdcAndInvoices() {
  console.log('🚀 Fixing Total Solution Cheque Clearance & Invoice Linkage...')

  // 1. Fetch NBQ Bank Account
  const nbqBank = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12020002' }
  })

  // 2. Fetch PDC Received Account
  const pdcAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12030001' }
  })

  // 3. Fetch Receipts for Total Solution
  const receipts = await prisma.paymentReceipt.findMany({
    where: {
      invoice: { clientName: { contains: 'Total Solution', mode: 'insensitive' } }
    }
  })

  console.log(`Found ${receipts.length} receipts for Total Solution:`)
  for (const r of receipts) {
    console.log(`  • Receipt #${r.receiptNumber} | Amount: ${r.amount} | Status: ${r.chequeStatus} | AccountId: ${r.accountId}`)
  }

  // 4. Update Tax Invoice JSF/TINV/26/001 status & amountPaid
  const taxInvoice = await prisma.invoice.findFirst({
    where: { invoiceNumber: 'JSF/TINV/26/001' }
  })

  if (taxInvoice) {
    const totalPaid = receipts.reduce((sum, r) => sum + r.amount, 0)
    await prisma.invoice.update({
      where: { id: taxInvoice.id },
      data: {
        amountPaid: totalPaid,
        status: totalPaid >= taxInvoice.amount ? 'PAID' : totalPaid > 0 ? 'PARTIAL' : 'ISSUED'
      }
    })
    console.log(`✅ Updated Tax Invoice JSF/TINV/26/001: amountPaid=${totalPaid}, status=${totalPaid >= taxInvoice.amount ? 'PAID' : 'PARTIAL'}`)
  }

  // 5. Post Journal Entry clearing PDC Received -> NBQ Bank for these 2 cheques
  if (nbqBank && pdcAcc) {
    const totalPdcAmount = 16275.00

    // Check if clearance journal entry already exists
    const existingClearance = await prisma.journalEntry.findFirst({
      where: {
        reference: 'PDC-CLEAR-TOTAL-SOLUTION'
      }
    })

    if (!existingClearance) {
      const lastJe = await prisma.journalEntry.findFirst({ orderBy: { journalNumber: 'desc' } })
      const nextJn = (lastJe?.journalNumber || 0) + 1

      await prisma.journalEntry.create({
        data: {
          journalNumber: nextJn,
          date: new Date('2025-07-21'),
          description: 'PDC Clearance: Cheques 1661 & 1675 deposited to NBQ Bank',
          reference: 'PDC-CLEAR-TOTAL-SOLUTION',
          status: 'POSTED',
          sourceType: 'PDC_CLEARANCE',
          lines: {
            create: [
              { accountId: nbqBank.id, debit: totalPdcAmount, credit: 0, description: 'Cheques 1661 & 1675 cleared into NBQ Bank' },
              { accountId: pdcAcc.id, debit: 0, credit: totalPdcAmount, description: 'PDC Received cleared into NBQ Bank' }
            ]
          }
        }
      })
      console.log(`✅ Posted Journal Entry #${nextJn}: DEBIT NBQ Bank AED 16,275.00 / CREDIT PDC Received AED 16,275.00`)
    }
  }

  // 6. Verify NBQ Bank & PDC Received live balances
  const nbqLines = await prisma.journalLine.findMany({
    where: { accountId: nbqBank?.id, journalEntry: { status: 'POSTED' } }
  })
  const nbqBalance = nbqLines.reduce((sum, l) => sum + l.debit - l.credit, 0)

  const pdcLines = await prisma.journalLine.findMany({
    where: { accountId: pdcAcc?.id, journalEntry: { status: 'POSTED' } }
  })
  const pdcBalance = pdcLines.reduce((sum, l) => sum + l.debit - l.credit, 0)

  console.log(`✅ Verified NBQ Bank Live Balance: AED ${nbqBalance.toFixed(2)}`)
  console.log(`✅ Verified PDC Received Live Balance: AED ${pdcBalance.toFixed(2)}`)
}

fixPdcAndInvoices().finally(() => prisma.$disconnect())
