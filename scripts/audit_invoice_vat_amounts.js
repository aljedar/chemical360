const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function auditInvoiceVATAmounts() {
  console.log('--- Auditing Invoice Amounts vs Subtotal and VAT ---')

  const invoices = await prisma.invoice.findMany({
    include: { items: true, journalLines: { include: { account: true } } }
  })

  for (const inv of invoices) {
    let subtotal = 0
    let vatAmount = 0
    for (const item of inv.items) {
      const lineSub = item.amount || (item.qty * item.unitPrice)
      subtotal += lineSub
      vatAmount += lineSub * 0.05
    }
    const roundedSub = Math.round(subtotal * 100) / 100
    const roundedVat = Math.round(vatAmount * 100) / 100
    const grossTotal = Math.round((roundedSub + roundedVat) * 100) / 100

    const arLine = inv.journalLines.find(l => l.debit > 0 && l.account?.accountNumber.startsWith('1205'))
    const arDebit = arLine ? arLine.debit : 0

    console.log(`Invoice #${inv.invoiceNumber} (${inv.type}):`)
    console.log(`  Stored amount: AED ${inv.amount}`)
    console.log(`  Subtotal:      AED ${roundedSub}`)
    console.log(`  VAT (5%):      AED ${roundedVat}`)
    console.log(`  Gross Total:   AED ${grossTotal}`)
    console.log(`  AR Debit:      AED ${arDebit}`)
    console.log(`  Amount Paid:   AED ${inv.amountPaid}`)
    console.log(`  Needs Repair:  ${inv.amount !== grossTotal ? 'YES ❌' : 'NO ✅'}`)
    console.log('----------------------------------------------------')
  }
}

auditInvoiceVATAmounts().finally(() => prisma.$disconnect())
