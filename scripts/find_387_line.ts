import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const linesWith387 = await prisma.journalLine.findMany({
    where: { debit: 387 },
    include: { account: true, journalEntry: true }
  })
  console.log(`Found ${linesWith387.length} lines with debit=387:`)
  for (const l of linesWith387) {
    console.log(`Line ID: ${l.id}, AccNum: ${l.account.accountNumber}, AccName: "${l.account.name}", JournalRef: "${l.journalEntry.reference}"`)
  }
}

main().finally(() => prisma.$disconnect())
