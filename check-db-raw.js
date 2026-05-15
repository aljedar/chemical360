const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const result = await prisma.$queryRaw`SELECT column_name, data_type, udt_name FROM information_schema.columns WHERE table_name = 'User' AND column_name = 'role'`;
  console.log('Column Info:', result);
  
  const usersRaw = await prisma.$queryRaw`SELECT * FROM "User"`;
  console.log('Raw Users:', usersRaw);
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
