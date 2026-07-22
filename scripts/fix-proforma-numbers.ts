import { prisma } from "../src/lib/prisma"

async function fixExistingProformaNumbers() {
  console.log("Starting Proforma Invoice number re-formatting...")
  const proformaInvoices = await prisma.invoice.findMany({
    where: { type: "PROFORMA" },
    select: { id: true, invoiceNumber: true }
  })

  let updatedCount = 0
  for (const inv of proformaInvoices) {
    const raw = inv.invoiceNumber
    // Match JSF-PRO-YYYY-XXXX or JSF-PRO-2026-0007-REV1 or PI-XXXXXX
    // Standardize to JSF/PINV/26/XXX or JSF/PINV/26/XXX REV1
    let num = 0
    let revSuffix = ""

    const revMatch = raw.match(/REV(\d+)$/i)
    if (revMatch) {
      revSuffix = ` REV${revMatch[1]}`
    }

    const numMatch = raw.match(/(\d+)(?:-REV\d+)?$/i)
    if (numMatch) {
      num = parseInt(numMatch[1], 10)
    }

    if (num > 0) {
      const yearStr = new Date().getFullYear().toString().slice(-2)
      const paddedNum = num.toString().padStart(3, '0')
      const newInvoiceNumber = `JSF/PINV/${yearStr}/${paddedNum}${revSuffix}`

      if (newInvoiceNumber !== raw) {
        await prisma.invoice.update({
          where: { id: inv.id },
          data: { invoiceNumber: newInvoiceNumber }
        })
        console.log(`Updated Proforma Invoice ${inv.id}: ${raw} -> ${newInvoiceNumber}`)
        updatedCount++
      }
    }
  }

  console.log(`Finished updating ${updatedCount} Proforma Invoices.`)
}

fixExistingProformaNumbers()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
