const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkRockanyAccount() {
  console.log('--- Inspecting Rockany Industries LLC Supplier & Ledger Accounts ---')

  const suppliers = await prisma.supplier.findMany({
    where: { name: { contains: 'Rockany' } }
  })
  console.log('Suppliers:', suppliers)

  const accounts = await prisma.ledgerAccount.findMany({
    where: {
      OR: [
        { name: { contains: 'Rockany' } },
        { accountNumber: { startsWith: '2100' } }
      ]
    }
  })
  console.log('Accounts under 2100 / Rockany:', accounts)
}

checkRockanyAccount().finally(() => prisma.$disconnect())
