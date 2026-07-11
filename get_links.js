const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const doId = await prisma.deliveryOrder.findFirst({ select: { id: true }});
  const taxId = await prisma.invoice.findFirst({ where: { type: 'TAX' }, select: { id: true }});
  const profId = await prisma.invoice.findFirst({ where: { type: 'PROFORMA' }, select: { id: true }});
  const qtnId = await prisma.quotation.findFirst({ select: { id: true }});
  const poId = await prisma.purchaseOrder.findFirst({ select: { id: true }});

  console.log('Delivery Note:', doId?.id);
  console.log('Tax Invoice:', taxId?.id);
  console.log('Proforma Invoice:', profId?.id);
  console.log('Quotation:', qtnId?.id);
  console.log('Purchase Order:', poId?.id);
}

main().then(() => prisma.$disconnect());
