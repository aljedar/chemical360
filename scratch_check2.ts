import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const quotes = await prisma.quotation.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10
  })
  
  for (const quote of quotes) {
    console.log("Quote:", quote.id, quote.quotationNumber)
    console.log("Status:", quote.status)
    console.log("PreparedBy:", quote.preparedBy)
    console.log("PreparedBySignature length:", quote.preparedBySignature?.length || 0)
    if (quote.preparedBySignature && quote.preparedBySignature.length > 0) {
      console.log("PreparedBySignature starts with:", quote.preparedBySignature.substring(0, 50))
    }
    console.log("---")
  }
}

main().catch(console.error).finally(() => prisma.$disconnect())
