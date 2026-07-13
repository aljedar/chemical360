import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const accs = await prisma.ledgerAccount.findMany({
    where: { accountNumber: { in: ['1205', '2100', '22050001', '22050002'] } }
  })
  console.log(accs)
}
main().finally(async () => {
  await prisma.$disconnect()
})
