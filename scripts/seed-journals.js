const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL
    }
  }
});

async function main() {
  console.log("Fetching accounts...");
  const accounts = await prisma.ledgerAccount.findMany({ take: 2 });
  
  if (accounts.length < 2) {
    console.error("Not enough accounts to post journal entries!");
    return;
  }

  const acc1 = accounts[0].id;
  const acc2 = accounts[1].id;

  console.log("Creating 5 dummy transactions for SARGUNESH BALU...");

  for (let i = 1; i <= 5; i++) {
    const amount = i * 1000 + 500;
    const entry = await prisma.journalEntry.create({
      data: {
        date: new Date(),
        reference: `SARGUNESH-BALU-${i}`,
        description: `Test Transaction ${i} for SARGUNESH BALU`,
        status: "POSTED",
        sourceType: "MANUAL",
        createdBy: "SYSTEM",
        lines: {
          create: [
            { accountId: acc1, debit: amount, credit: 0, description: "Debit part" },
            { accountId: acc2, debit: 0, credit: amount, description: "Credit part" }
          ]
        }
      }
    });
    console.log(`Created Entry: ${entry.id} - ${entry.reference}`);
  }

  console.log("Done seeding dummy transactions.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
