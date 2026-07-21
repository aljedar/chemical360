import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const invoices = await prisma.invoice.findMany({
    where: {
      type: "TAX"
    }
  })

  let count = 0
  for (const inv of invoices) {
    if (inv.invoiceNumber.startsWith('JSF-TINV-')) {
      let revSuffix = ''
      let cleanNum = inv.invoiceNumber

      if (cleanNum.includes('-REV')) {
        const partsRev = cleanNum.split('-REV')
        cleanNum = partsRev[0]
        revSuffix = ' REV' + partsRev[1]
      } else if (cleanNum.includes(' REV')) {
        const partsRev = cleanNum.split(' REV')
        cleanNum = partsRev[0]
        revSuffix = ' REV' + partsRev[1]
      }

      const parts = cleanNum.split('-')
      if (parts.length >= 4) {
        const yearStr = parts[2].slice(-2)
        const rawSeq = parts[3].replace(/^0+/, '') || '1'
        const paddedSeq = rawSeq.length >= 3 ? rawSeq : rawSeq.padStart(3, '0')
        const newNumber = `JSF/TINV/${yearStr}/${paddedSeq}${revSuffix}`

        try {
          await prisma.invoice.update({
            where: { id: inv.id },
            data: { invoiceNumber: newNumber }
          })
          console.log(`Updated ${inv.invoiceNumber} -> ${newNumber}`)
          count++
        } catch (err: any) {
          console.error(`Error updating ${inv.invoiceNumber} -> ${newNumber}:`, err.message)
        }
      }
    }
  }

  console.log(`Finished migrating ${count} Tax Invoices.`)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
