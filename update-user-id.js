const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.findUnique({ where: { email: 'admin@jsfgroups.com' } });
  if (user) {
    // Delete and recreate with correct ID (since ID is primary key)
    await prisma.user.delete({ where: { id: user.id } });
    await prisma.user.create({
      data: {
        ...user,
        id: 'cmp3w55u20000rhccii4vbemy'
      }
    });
    console.log('User ID updated to cmp3w55u20000rhccii4vbemy');
  } else {
    console.log('User not found');
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
