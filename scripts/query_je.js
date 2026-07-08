const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const je = await prisma.journalEntry.findUnique({
    where: { id: 'cmrbun2w90000l504lovz3byn' },
    include: { lines: { include: { account: true } } }
  });
  console.log(JSON.stringify(je, null, 2));
}
run();
