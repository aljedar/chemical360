import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixTaxInvoiceNumberAndPadding() {
  console.log('Fixing Tax Invoice number and padLength in database…')

  // 1. Update SequenceConfig for TAX_INVOICE and PROFORMA_INVOICE to padLength 3
  await prisma.sequenceConfig.updateMany({
    where: { key: { in: ['TAX_INVOICE', 'PROFORMA_INVOICE'] } },
    data: { padLength: 3 }
  })
  console.log('  ✓ Set padLength = 3 in SequenceConfig for TAX_INVOICE & PROFORMA_INVOICE')

  // 2. Fix existing invoice JSF/TINV/26/0001 -> JSF/TINV/26/001
  const inv = await prisma.invoice.findFirst({
    where: { invoiceNumber: 'JSF/TINV/26/0001' }
  })

  if (inv) {
    await prisma.invoice.update({
      where: { id: inv.id },
      data: { invoiceNumber: 'JSF/TINV/26/001' }
    })
    console.log(`  ✓ Updated Invoice ID ${inv.id}: "JSF/TINV/26/0001" -> "JSF/TINV/26/001"`)

    // Also update associated journal entry if any
    const updatedJe = await prisma.journalEntry.updateMany({
      where: { sourceType: 'INVOICE', sourceId: inv.id },
      data: {
        reference: 'JSF/TINV/26/001',
        description: 'Sales Invoice: JSF/TINV/26/001'
      }
    })
    console.log(`  ✓ Updated ${updatedJe.count} journal entry reference to "JSF/TINV/26/001"`)
  } else {
    console.log('  - Invoice JSF/TINV/26/0001 not found (already updated)')
  }
}

fixTaxInvoiceNumberAndPadding().finally(() => prisma.$disconnect())
