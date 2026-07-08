const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const arAccounts = await prisma.ledgerAccount.findMany({ where: { accountNumber: { startsWith: '1205' } } });
  const arAccountIds = arAccounts.map(a => a.id);
  
  const lines = await prisma.journalLine.findMany({
    where: { accountId: { in: arAccountIds } },
    include: { journalEntry: true, account: true }
  });
  console.log("\nAR Journal Lines:");
  console.log(JSON.stringify(lines, null, 2));
  
  const client = await prisma.client.findFirst({ where: { name: 'AUTOTEST-NOVO-CINEMAS' } });
  if (client) {
    const tx = await prisma.customerTransaction.findMany({ where: { clientId: client.id } });
    console.log("\nCustomer Transactions:", JSON.stringify(tx, null, 2));
  }
}
run();
