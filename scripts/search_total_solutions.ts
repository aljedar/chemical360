import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function check() {
  console.log("=== VENDORS / SUPPLIERS CONTAINING 'TOTAL' / 'SOLUTION' ===");
  const suppliers = await prisma.supplier.findMany({
    where: {
      OR: [
        { name: { contains: 'Total', mode: 'insensitive' } },
        { name: { contains: 'Solution', mode: 'insensitive' } },
        { name: { contains: 'Al Jedar', mode: 'insensitive' } },
        { name: { contains: 'Rockany', mode: 'insensitive' } }
      ]
    }
  });
  console.table(suppliers);

  console.log("\n=== VENDOR BILLS CONTAINING 'TOTAL' OR SUPPLIER 'TOTAL' ===");
  const bills = await prisma.vendorBill.findMany({
    where: {
      OR: [
        { vendorName: { contains: 'Total', mode: 'insensitive' } },
        { notes: { contains: 'Total', mode: 'insensitive' } },
        { supplier: { name: { contains: 'Total', mode: 'insensitive' } } }
      ]
    },
    include: {
      supplier: true,
      account: true,
      journalLines: {
        include: { account: true }
      }
    }
  });
  console.table(bills.map(b => ({
    id: b.id,
    billNumber: b.billNumber,
    vendorName: b.vendorName || b.supplier?.name,
    amount: b.amount,
    headerAccount: b.account?.accountNumber + " - " + b.account?.name,
    date: b.date
  })));

  console.log("\n=== ALL SUPPLIERS IN SYSTEM ===");
  const allSuppliers = await prisma.supplier.findMany({
    select: { id: true, name: true }
  });
  console.table(allSuppliers);
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
