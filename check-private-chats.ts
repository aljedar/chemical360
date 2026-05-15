import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const messages = await prisma.chatMessage.findMany({
    where: {
      NOT: {
        receiverId: null
      }
    },
    orderBy: {
      createdAt: 'desc'
    },
    take: 10
  })
  console.log('Recent Private Messages:', messages)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
