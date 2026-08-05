import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const line = await prisma.journalLine.findUnique({
    where: { id: 'cms5orshw0006jo04o1yjaot4' }
  })
  const vatAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1208' } }
  })

  if (line && vatAcc) {
    await prisma.journalLine.update({
      where: { id: line.id },
      data: { accountId: vatAcc.id }
    })
    console.log(`Successfully updated line ${line.id} to account ${vatAcc.accountNumber} (${vatAcc.name}).`)
  } else {
    console.log('Line or VAT Account not found!')
  }
}

main().finally(() => prisma.$disconnect())
