import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixInvoiceVATAmounts() {
  console.log('🚀 Repairing Tax Invoice Amounts to include 5% VAT (Gross Total)...')

  const invoices = await prisma.invoice.findMany({
    include: { items: true }
  })

  for (const inv of invoices) {
    if (inv.items.length === 0) continue

    let subtotal = 0
    for (const item of inv.items) {
      subtotal += (item.total || (item.quantity * item.unitPrice))
    }

    const roundedSub = Math.round(subtotal * 100) / 100
    const vatAmount = Math.round((roundedSub * 0.05) * 100) / 100
    const grossTotal = Math.round((roundedSub + vatAmount) * 100) / 100

    if (inv.amount !== grossTotal || inv.vatAmount !== vatAmount) {
      await prisma.invoice.update({
        where: { id: inv.id },
        data: {
          amount: grossTotal,
          vatAmount: vatAmount
        }
      })
      console.log(`  ✅ REPAIRED Invoice #${inv.invoiceNumber} (${inv.type}): amount updated from ${inv.amount} ──► ${grossTotal} (Subtotal: ${roundedSub} + VAT: ${vatAmount})`)
    } else {
      console.log(`  OK Invoice #${inv.invoiceNumber} (${inv.type}): amount is already ${grossTotal}`)
    }
  }

  console.log('\n✓ Tax Invoice Amounts successfully repaired in database!')
}

fixInvoiceVATAmounts().finally(() => prisma.$disconnect())
