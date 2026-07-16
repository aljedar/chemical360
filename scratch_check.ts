import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const quote = await prisma.quotation.findFirst({
    orderBy: { createdAt: 'desc' },
  })
  if (quote) {
    console.log("Quote:", quote.id)
    console.log("PreparedBySignature starts with:", quote.preparedBySignature?.substring(0, 100))
    console.log("PreparedBySignature length:", quote.preparedBySignature?.length)
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
