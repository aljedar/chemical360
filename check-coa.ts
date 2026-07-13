import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const creditors = await prisma.ledgerAccount.findMany({
    where: { name: { contains: 'creditor', mode: 'insensitive' } }
  })
  console.log("CREDITORS:", creditors)

  const accountsPayable = await prisma.ledgerAccount.findMany({
    where: { name: { contains: 'payable', mode: 'insensitive' } }
  })
  console.log("PAYABLE:", accountsPayable)
}

main().finally(async () => {
  await prisma.$disconnect()
})
