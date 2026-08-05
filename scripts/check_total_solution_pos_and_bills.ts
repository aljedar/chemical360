import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function check() {
  console.log("=== PURCHASE ORDERS FOR TOTAL SOLUTION JOB ORDERS ===");
  const pos = await prisma.purchaseOrder.findMany({
    where: {
      jobOrder: {
        client: {
          name: { contains: 'Total Solution', mode: 'insensitive' }
        }
      }
    },
    include: {
      supplier: true,
      jobOrder: true,
      vendorBill: {
        include: {
          journalLines: {
            include: { account: true }
          }
        }
      }
    }
  });

  console.log(`Found ${pos.length} Purchase Orders linked to Total Solution Job Orders:`);
  for (const po of pos) {
    console.log(`\nPO #: ${po.poNumber} | Supplier: ${po.supplier?.name} | Total Cost: ${po.totalCost} | JO: ${po.jobOrder?.jobOrderNumber}`);
    if (po.vendorBill) {
      console.log(`  Linked Vendor Bill: ${po.vendorBill.billNumber} (Amount: ${po.vendorBill.amount})`);
      for (const jl of po.vendorBill.journalLines) {
        console.log(`    - ${jl.account?.accountNumber} ${jl.account?.name}: Debit=${jl.debit}, Credit=${jl.credit}, Desc=${jl.description}`);
      }
    } else {
      console.log(`  Linked Vendor Bill: NONE`);
    }
  }

  console.log("\n=== ALL VENDOR BILLS AND THEIR JOB ORDERS / NOTES ===");
  const bills = await prisma.vendorBill.findMany({
    include: {
      account: true,
      journalLines: { include: { account: true } }
    }
  });
  console.table(bills.map(b => ({
    billNumber: b.billNumber,
    vendorName: b.vendorName,
    amount: b.amount,
    date: b.date,
    headerAccount: b.account ? `${b.account.accountNumber} - ${b.account.name}` : 'None',
    notes: b.notes
  })));
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
