import { prisma } from "../src/lib/prisma"

async function fixExistingDONumbers() {
  console.log("Starting Delivery Order number re-formatting...")
  const allDOs = await prisma.deliveryOrder.findMany({
    select: { id: true, doNumber: true }
  })

  let updatedCount = 0
  for (const doRecord of allDOs) {
    const raw = doRecord.doNumber
    // Pattern match: JSF/DO/YY/XX (with optional REV suffix)
    // Example: JSF/DO/26/12 -> JSF/DO/26/012
    // Example: JSF/DO/26/12 REV1 -> JSF/DO/26/012 REV1
    const match = raw.match(/^JSF\/DO\/(\d{2})\/(\d{1,2})(\s+REV.*)?$/i)
    if (match) {
      const year = match[1]
      const num = match[2]
      const suffix = match[3] || ""
      const paddedNum = num.padStart(3, '0')
      const newDoNumber = `JSF/DO/${year}/${paddedNum}${suffix}`

      if (newDoNumber !== raw) {
        await prisma.deliveryOrder.update({
          where: { id: doRecord.id },
          data: { doNumber: newDoNumber }
        })
        console.log(`Updated DO ${doRecord.id}: ${raw} -> ${newDoNumber}`)
        updatedCount++
      }
    }
  }

  console.log(`Finished updating ${updatedCount} Delivery Orders.`)
}

fixExistingDONumbers()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => {
    prisma.$disconnect()
  })
