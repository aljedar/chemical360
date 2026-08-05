import { prisma } from './src/lib/prisma';

async function test() {
  const purchaseOrdersRaw = await prisma.$queryRaw`
    SELECT 
      po.*,
      s.name as "supplierName",
      s.country as "supplierCountry",
      s.class as "supplierClass",
      s."supplierCode" as "supplierCode",
      c.name as "clientName",
      jo."jobOrderNumber" as "jobOrderNumber",
      (SELECT g."grnNumber" FROM "GoodsReceiptNotice" g WHERE g."poId" = po.id LIMIT 1) as "grnNumber"
    FROM "PurchaseOrder" po
    LEFT JOIN "Supplier" s ON po."supplierId" = s.id
    LEFT JOIN "JobOrder" jo ON po."jobOrderId" = jo.id
    LEFT JOIN "Quotation" q ON jo."quotationId" = q.id
    LEFT JOIN "Enquiry" e ON q."enquiryId" = e.id
    LEFT JOIN "Client" c ON e."clientId" = c.id
    ORDER BY po."createdAt" DESC
  ` as any[];

  console.log('Query count:', purchaseOrdersRaw.length);
  if (purchaseOrdersRaw.length > 0) {
    console.log('Sample row:', purchaseOrdersRaw[0]);
  }
}

test().catch(console.error).finally(() => prisma.$disconnect());
