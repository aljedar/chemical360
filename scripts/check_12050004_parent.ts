import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkParent() {
  const acc12050004 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12050004' }
  })

  const main1205 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '1205' }
  })

  console.log('12050004 Account details:', acc12050004)
  console.log('1205 Main Category details:', main1205)
}

checkParent().finally(() => prisma.$disconnect())
