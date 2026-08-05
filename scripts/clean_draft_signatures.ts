import { prisma } from '../src/lib/prisma';

async function cleanupDraftSignatures() {
  const result = await prisma.purchaseOrder.updateMany({
    where: {
      controlStatus: { in: ['DRAFT', 'SENT_FOR_APPROVAL'] }
    },
    data: {
      authorizedBySignature: null,
      approvedBySignature: null
    }
  });

  console.log(`[Cleaned] Reset signatures on ${result.count} draft/pending Purchase Orders.`);
}

cleanupDraftSignatures()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
