import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const dos = await prisma.deliveryOrder.findMany()
  let count = 0
  for (const doc of dos) {
    if (doc.doNumber.includes('JSF-DO-')) {
      const newNumber = doc.doNumber.replace(/-/g, '/')
      await prisma.deliveryOrder.update({
        where: { id: doc.id },
        data: { doNumber: newNumber }
      })
      count++
      console.log(`Updated ${doc.doNumber} to ${newNumber}`)
    }
  }
  console.log(`Updated ${count} Delivery Orders.`)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
