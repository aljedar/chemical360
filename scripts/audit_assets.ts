import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function auditCashAccounts() {
  console.log('--- AUDITING ASSET ACCOUNTS ---')
  const accounts = await prisma.ledgerAccount.findMany({
    where: { type: 'ASSET' }
  })
  for (const a of accounts) {
    console.log(`ID: ${a.id} | Code: ${a.accountNumber} | Name: "${a.name}" | SubType: "${a.subType}"`)
  }
}

auditCashAccounts().finally(() => prisma.$disconnect())
