const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  const user = await prisma.user.upsert({
    where: { email: 'sales@jsfgroups.com' },
    update: { role: 'SALES', name: 'Sales User' },
    create: {
      email: 'sales@jsfgroups.com',
      name: 'Sales User',
      role: 'SALES',
    },
  })
  console.log('User created/updated:', user)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
