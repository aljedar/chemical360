const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const jos = await prisma.jobOrder.findMany({
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: { quotation: { select: { id: true, quotationNumber: true, version: true, status: true, clientResponse: true } } }
  });
  console.log(JSON.stringify(jos, null, 2));
}
run();
