import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function check() {
  console.log("=== JOURNAL LINES FOR ACCOUNT 12500001 (INVENTORY) ===");
  const invAccount = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '12500001' }
  });
  if (!invAccount) {
    console.log("Account 12500001 not found");
    return;
  }

  const lines = await prisma.journalLine.findMany({
    where: { accountId: invAccount.id },
    include: {
      journalEntry: true
    }
  });

  console.table(lines.map(l => ({
    date: l.journalEntry?.date,
    journalNumber: l.journalEntry?.entryNumber,
    description: l.description || l.journalEntry?.narration,
    sourceType: l.journalEntry?.sourceType,
    sourceId: l.journalEntry?.sourceId,
    debit: l.debit,
    credit: l.credit
  })));
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
