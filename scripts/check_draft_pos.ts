import { prisma } from '../src/lib/prisma';

async function checkPOs() {
  const draftPOs = await prisma.purchaseOrder.findMany({
    where: { controlStatus: { in: ['DRAFT', 'SENT_FOR_APPROVAL'] } },
    select: {
      id: true,
      poNumber: true,
      controlStatus: true,
      authorizedBy: true,
      authorizedBySignature: true,
      approvedBy: true,
      approvedBySignature: true
    }
  });

  console.log('Draft / Sent For Approval POs count:', draftPOs.length);
  console.log(JSON.stringify(draftPOs, null, 2));
}

checkPOs().catch(console.error).finally(() => prisma.$disconnect());
