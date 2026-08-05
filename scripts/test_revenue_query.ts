import { prisma } from "../src/lib/prisma";

async function testRevenueQuery() {
  const clientsRaw: any = await prisma.$queryRaw`
    SELECT 
      c.id, 
      c.name, 
      c."clientCode", 
      COALESCE((
        SELECT SUM(i.amount)
        FROM "Invoice" i
        LEFT JOIN "JobOrder" jo ON i."jobOrderId" = jo.id
        LEFT JOIN "Quotation" q ON (i."quotationId" = q.id OR jo."quotationId" = q.id)
        LEFT JOIN "Enquiry" e ON q."enquiryId" = e.id
        WHERE (
          LOWER(i."clientName") = LOWER(c.name)
          OR e."clientId" = c.id
        )
        AND i.type = 'TAX'
        AND i.status != 'DRAFT'
      ), 0) as revenue
    FROM "Client" c
    WHERE c."isDeleted" = false
    ORDER BY c."createdAt" DESC
  `;

  console.log("=== NEW REVENUE QUERY RESULT ===");
  clientsRaw.forEach((c: any) => {
    console.log(`Client: ${c.name} (#ID: ${c.clientCode}) => Revenue: AED ${Number(c.revenue).toLocaleString('en-GB', { minimumFractionDigits: 2 })}`);
  });
}

testRevenueQuery().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
