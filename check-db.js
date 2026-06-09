require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const quote = await prisma.quotation.findFirst({
    where: { quotationNumber: { contains: '107' } }
  });
  console.log("Client PO:", quote.clientPurchaseOrder);
}
main().finally(() => prisma.$disconnect());
