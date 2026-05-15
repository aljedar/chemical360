const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany();
  console.log('Users found:', users.length);
  users.forEach(u => console.log(`- ${u.name} (${u.role}): ${u.id}`));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
