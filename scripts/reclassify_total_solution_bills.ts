import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("🚀 Starting reclassification of Total Solution Vendor Bills to 12500001 INVENTORY...");

  // 1. Fetch 12500001 INVENTORY account
  const invAccount = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: "12500001" }
  });

  if (!invAccount) {
    throw new Error("Ledger account 12500001 INVENTORY not found!");
  }

  console.log(`Found Inventory Account: [${invAccount.accountNumber}] ${invAccount.name} (ID: ${invAccount.id})`);

  const billNumbers = ["23904", "3715", "26795", "4417"];

  for (const billNo of billNumbers) {
    const bill = await prisma.vendorBill.findFirst({
      where: { billNumber: billNo },
      include: {
        journalLines: {
          include: { account: true }
        }
      }
    });

    if (!bill) {
      console.log(`⚠️ Bill #${billNo} not found in database.`);
      continue;
    }

    console.log(`\nProcessing Bill #${bill.billNumber} (Current Header Account ID: ${bill.accountId})`);

    // Update VendorBill header accountId
    await prisma.vendorBill.update({
      where: { id: bill.id },
      data: { accountId: invAccount.id }
    });

    // Update non-VAT, non-AP debit journal line to 12500001 INVENTORY
    for (const jl of bill.journalLines) {
      // If line is debit and not VAT input (29090005) and not AP (21000005 / 21000006)
      if (jl.debit > 0 && !jl.account?.accountNumber?.startsWith("2909") && !jl.account?.accountNumber?.startsWith("2100")) {
        const oldAcc = `${jl.account?.accountNumber} - ${jl.account?.name}`;
        await prisma.journalLine.update({
          where: { id: jl.id },
          data: {
            accountId: invAccount.id,
            description: `INVENTORY — ${bill.billNumber} (${bill.vendorName || "Supplier"})`
          }
        });
        console.log(`  ✓ Updated JournalLine (${jl.id}): Reassigned from [${oldAcc}] to [12500001 INVENTORY] (Debit: AED ${jl.debit})`);
      }
    }
  }

  console.log("\n=== VERIFYING NEW INVENTORY LEDGER (12500001) ===");
  const lines = await prisma.journalLine.findMany({
    where: { accountId: invAccount.id },
    include: { journalEntry: true }
  });

  let totalDebit = 0;
  let totalCredit = 0;

  console.table(lines.map(l => {
    totalDebit += l.debit;
    totalCredit += l.credit;
    return {
      date: l.journalEntry?.date ? new Date(l.journalEntry.date).toISOString().split('T')[0] : 'N/A',
      description: l.description,
      debit: l.debit,
      credit: l.credit
    };
  }));

  console.log(`\nTotal Inventory Debits:  AED ${totalDebit.toFixed(2)}`);
  console.log(`Total Inventory Credits: AED ${totalCredit.toFixed(2)}`);
  console.log(`New Net Inventory Balance: AED ${(totalDebit - totalCredit).toFixed(2)}`);
}

main()
  .catch((e) => {
    console.error("Error reclassifying bills:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
