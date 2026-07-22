import { prisma } from "../src/lib/prisma"

async function stripRevFromInvoiceNumbers() {
  console.log("Stripping REV suffixes from database invoice numbers...")
  const invoices = await prisma.invoice.findMany({
    select: { id: true, invoiceNumber: true }
  })

  let updatedCount = 0
  for (const inv of invoices) {
    const raw = inv.invoiceNumber
    if (raw.includes(" REV") || raw.includes(" rev")) {
      const cleanNumber = raw.split(" REV")[0].split(" rev")[0]
      await prisma.invoice.update({
        where: { id: inv.id },
        data: { invoiceNumber: cleanNumber }
      })
      console.log(`Cleaned invoice ${inv.id}: ${raw} -> ${cleanNumber}`)
      updatedCount++
    }
  }

  console.log(`Finished cleaning ${updatedCount} invoice records.`)
}

stripRevFromInvoiceNumbers()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
