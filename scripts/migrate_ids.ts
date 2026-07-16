import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting ID migration...')

  // Migrate Clients
  const clients = await prisma.client.findMany()
  for (const client of clients) {
    if (client.clientCode?.startsWith('1205')) {
      const baseCode = client.name
        .replace(/[^a-zA-Z]/g, "")
        .substring(0, 3)
        .toUpperCase()
        .padEnd(3, "X")
      
      let finalCode = baseCode
      let counter = 1
      let existing = await prisma.client.findFirst({
        where: { clientCode: finalCode, id: { not: client.id } }
      })

      while (existing) {
        finalCode = `${baseCode}${counter}`
        existing = await prisma.client.findFirst({
          where: { clientCode: finalCode, id: { not: client.id } }
        })
        counter++
      }

      await prisma.client.update({
        where: { id: client.id },
        data: { clientCode: finalCode }
      })
      console.log(`Updated client ${client.name} to ${finalCode}`)
    }
  }

  // Migrate Suppliers
  const suppliers = await prisma.supplier.findMany()
  for (const supplier of suppliers) {
    if (supplier.supplierCode?.startsWith('2100')) {
      const baseCode = supplier.name
        .replace(/[^a-zA-Z]/g, "")
        .substring(0, 4)
        .toUpperCase()
        .padEnd(4, "X")
      
      let finalCode = baseCode
      let counter = 1
      let existing = await prisma.supplier.findFirst({
        where: { supplierCode: finalCode, id: { not: supplier.id } }
      })

      while (existing) {
        finalCode = `${baseCode}${counter}`
        existing = await prisma.supplier.findFirst({
          where: { supplierCode: finalCode, id: { not: supplier.id } }
        })
        counter++
      }

      await prisma.supplier.update({
        where: { id: supplier.id },
        data: { supplierCode: finalCode }
      })
      console.log(`Updated supplier ${supplier.name} to ${finalCode}`)
    }
  }

  console.log('Migration complete.')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
