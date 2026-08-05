import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function checkClients() {
  const clients = await prisma.client.findMany({
    select: { id: true, name: true, isDeleted: true }
  })
  console.log('CLIENTS IN DATABASE:', clients)
}

checkClients().finally(() => prisma.$disconnect())
