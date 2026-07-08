import { prisma } from "../src/lib/prisma";
import { getArAgingReport } from "../src/app/actions/reports";

async function main() {
  const aging = await getArAgingReport();
  console.log("AR Aging Summary:", aging.summary);
  console.log("AR Aging Details:", JSON.stringify(aging.details, null, 2));

  const invoices = await prisma.invoice.findMany({
    include: {
      payments: true,
      journalLines: { include: { account: true } }
    }
  });
  console.log("Invoices in DB:", JSON.stringify(invoices, null, 2));
}

main().catch(console.error);
