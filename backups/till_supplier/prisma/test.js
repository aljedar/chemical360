const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()
async function main() {
  console.log("Testing Prisma initialization...")
  try {
    const clients = await prisma.client.findMany()
    console.log("Success! Found", clients.length, "clients.")
  } catch (e) {
    console.error("Failed to initialize:", e.message)
    console.error(e)
  } finally {
    await prisma.$disconnect()
  }
}
main()
