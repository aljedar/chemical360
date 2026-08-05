import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function sanitizeProformaInvoices() {
  console.log('Sanitizing Proforma Invoices in database…')

  const piInvoices = await prisma.invoice.findMany({
    where: {
      invoiceNumber: { startsWith: 'PI-' }
    }
  })

  console.log(`Found ${piInvoices.length} invoices with PI- prefix.`)

  for (let i = 0; i < piInvoices.length; i++) {
    const inv = piInvoices[i]
    const padded = String(i + 1).padStart(3, '0')
    const newNumber = `JSF/PINV/26/${padded}`

    await prisma.invoice.update({
      where: { id: inv.id },
      data: { invoiceNumber: newNumber }
    })
    console.log(`  ✓ Updated Invoice ID ${inv.id}: "${inv.invoiceNumber}" -> "${newNumber}"`)

    // Update journal entry if any
    await prisma.journalEntry.updateMany({
      where: { sourceType: 'INVOICE', sourceId: inv.id },
      data: {
        reference: newNumber,
        description: `Proforma Invoice: ${newNumber}`
      }
    })
  }

  // Update current counter in SequenceConfig for PROFORMA_INVOICE if needed
  if (piInvoices.length > 0) {
    await prisma.sequenceConfig.updateMany({
      where: { key: 'PROFORMA_INVOICE' },
      data: { currentValue: piInvoices.length + 1 }
    })
  }
}

sanitizeProformaInvoices().finally(() => prisma.$disconnect())
