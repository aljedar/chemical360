import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function check() {
  console.log("=== ALL VENDOR BILLS AND THEIR DEBIT ACCOUNTS ===");
  const bills = await prisma.vendorBill.findMany({
    include: {
      journalLines: {
        include: {
          account: true
        }
      },
      account: true,
      items: true
    }
  });

  for (const b of bills) {
    console.log(`\nBill #: ${b.billNumber} | Vendor: ${b.vendorName} | Amount: ${b.amount} | Date: ${b.date}`);
    console.log(`Header Account: ${b.account ? `${b.account.accountNumber} - ${b.account.name}` : "None"}`);
    console.log("Journal Lines:");
    if (b.journalLines.length === 0) {
      console.log("  (No Journal Lines attached)");
    } else {
      for (const jl of b.journalLines) {
        console.log(`  - ${jl.account?.accountNumber || 'NO_ACC_NUM'} ${jl.account?.name || 'NO_NAME'}: Debit=${jl.debit}, Credit=${jl.credit}, Desc=${jl.description}`);
      }
    }
  }
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
