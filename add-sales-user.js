const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  await prisma.user.upsert({
    where: { email: 'sales@jsfgroups.com' },
    update: { id: 'cmp3w55u20000rhccii4vbemz', role: 'SALES', name: 'JSF Sales' },
    create: {
      id: 'cmp3w55u20000rhccii4vbemz',
      email: 'sales@jsfgroups.com',
      name: 'JSF Sales',
      role: 'SALES'
    }
  });
  console.log('Sales user added/updated');
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
