import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  // First, find and delete any existing user with this email to avoid unique constraint issues
  // if we can't update the ID (Prisma doesn't allow updating IDs easily)
  await prisma.user.deleteMany({
    where: { email: 'sales@jsfgroups.com' }
  })

  // Create the user with the EXACT ID from auth.ts
  const user = await prisma.user.create({
    data: {
      id: 'cmp53vz950000rhw8y5nafdus',
      email: 'sales@jsfgroups.com',
      name: 'Sales User',
      role: 'SALES'
    }
  })

  console.log('Successfully recreated Sales User with correct ID:', user.id)
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
