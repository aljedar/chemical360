import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("=== AUDITING ALL INVOICES ===");
  const invoices = await prisma.invoice.findMany();
  invoices.forEach(inv => {
    console.log({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      type: inv.type,
      amount: inv.amount,
      status: inv.status,
      issuedAt: inv.issuedAt,
      clientName: inv.clientName
    });
  });

  console.log("\n=== AUDITING ALL JOB ORDERS ===");
  const jobOrders = await prisma.jobOrder.findMany();
  jobOrders.forEach(jo => {
    console.log({
      id: jo.id,
      jobOrderNumber: jo.jobOrderNumber,
      status: jo.status,
      startDate: jo.startDate,
      totalPrice: jo.totalPrice
    });
  });

  console.log("\n=== AUDITING ALL ENQUIRIES ===");
  const enquiries = await prisma.enquiry.findMany();
  enquiries.forEach(e => {
    console.log({
      id: e.id,
      enquiryNumber: e.enquiryNumber,
      status: e.status,
      description: e.description
    });
  });
}

main().then(() => process.exit(0)).catch(err => {
  console.error(err);
  process.exit(1);
});
