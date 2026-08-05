import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("=== AUDITING CLIENT REVENUE ===");
  const clients = await prisma.client.findMany({
    where: { isDeleted: false }
  });

  for (const c of clients) {
    console.log(`\nClient: ${c.name} | ID: ${c.id} | Code/GL: ${c.clientCode}`);
    
    // Check CustomerTransactions
    const customerTxs = await prisma.customerTransaction.findMany({
      where: { clientId: c.id },
      include: { invoice: true }
    });
    console.log(`  CustomerTransactions count: ${customerTxs.length}`);
    customerTxs.forEach(t => {
      console.log(`    TX ID: ${t.id} | InvoiceID: ${t.invoiceId} | Inv Number: ${t.invoice?.invoiceNumber} | Inv Amount: ${t.invoice?.amount} | Inv Status: ${t.invoice?.status}`);
    });

    // Check Invoices linked via clientName or relation
    const invoices = await prisma.invoice.findMany({
      where: {
        OR: [
          { clientName: { contains: c.name, mode: "insensitive" } },
          { jobOrder: { quotation: { enquiry: { clientId: c.id } } } },
          { quotation: { enquiry: { clientId: c.id } } },
          { deliveryOrder: { jobOrder: { quotation: { enquiry: { clientId: c.id } } } } }
        ]
      }
    });
    console.log(`  All Linked Invoices count: ${invoices.length}`);
    let sumPaid = 0;
    let sumTotal = 0;
    invoices.forEach(inv => {
      console.log(`    Inv: ${inv.invoiceNumber} | Amount: ${inv.amount} | Status: ${inv.status} | ClientName Field: ${inv.clientName}`);
      if (inv.status === "PAID") sumPaid += inv.amount;
      sumTotal += inv.amount;
    });
    console.log(`  Sum of Paid Invoices: ${sumPaid}`);
    console.log(`  Sum of All Invoices: ${sumTotal}`);

    // Query via raw SQL as page.tsx currently does
    const rawResult: any = await prisma.$queryRaw`
      SELECT 
        COALESCE((
          SELECT SUM(i.amount)
          FROM "CustomerTransaction" t
          JOIN "Invoice" i ON t."invoiceId" = i.id
          WHERE t."clientId" = ${c.id} AND i.status = 'PAID'
        ), 0) as revenue_paid,
        COALESCE((
          SELECT SUM(i.amount)
          FROM "CustomerTransaction" t
          JOIN "Invoice" i ON t."invoiceId" = i.id
          WHERE t."clientId" = ${c.id}
        ), 0) as revenue_all_tx
    `;
    console.log(`  Current page.tsx Query Result for ${c.name}:`, rawResult);
  }
}

main().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
