const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  console.log('Fetching all Purchase Orders...');
  const pos = await prisma.purchaseOrder.findMany({
    orderBy: { createdAt: 'asc' }
  });

  let updateCount = 0;
  const sequences = {};

  for (const po of pos) {
    if (po.poNumber && po.poNumber.startsWith('JSF/PO/')) {
      const parts = po.poNumber.split('/');
      if (parts.length === 4) {
        const year = parts[2];
        const seq = parseInt(parts[3], 10);
        if (!isNaN(seq)) {
          if (!sequences[year] || seq > sequences[year]) {
            sequences[year] = seq;
          }
        }
      }
    }
  }

  for (const po of pos) {
    if (!po.poNumber.startsWith('JSF/PO/')) {
      const yearStr = new Date(po.createdAt).getFullYear().toString().slice(-2);
      
      if (!sequences[yearStr]) {
        sequences[yearStr] = 0;
      }
      
      sequences[yearStr]++;
      const nextSeq = sequences[yearStr];
      
      const newPoNumber = `JSF/PO/${yearStr}/${nextSeq.toString().padStart(3, '0')}`;
      
      console.log(`Updating ${po.poNumber} -> ${newPoNumber}`);
      
      await prisma.purchaseOrder.update({
        where: { id: po.id },
        data: { poNumber: newPoNumber }
      });
      
      updateCount++;
    }
  }

  console.log(`Migration complete! Updated ${updateCount} Purchase Orders.`);
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
