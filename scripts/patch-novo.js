const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function patch() {
  const arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: '12050006' } });
  if (!arAcc) return console.log("Account 12050006 not found");

  const wrongArAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: '12050001' } });
  const generalArAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: '1200' } });

  const client = await prisma.client.findFirst({ where: { clientCode: '12050006' } });
  if (!client) return console.log("Client not found");

  // Fix Invoice AR lines
  const invoiceJE = await prisma.journalEntry.findFirst({ where: { reference: 'JSF-TINV-26-01' } });
  if (invoiceJE && wrongArAcc) {
    await prisma.journalLine.updateMany({
      where: { journalEntryId: invoiceJE.id, accountId: wrongArAcc.id },
      data: { accountId: arAcc.id, contactId: client.id }
    });
  }

  // Fix Reversal AR lines
  const revInvoiceJE = await prisma.journalEntry.findFirst({ where: { reference: 'REV-JSF-TINV-26-01' } });
  if (revInvoiceJE && wrongArAcc) {
    await prisma.journalLine.updateMany({
      where: { journalEntryId: revInvoiceJE.id, accountId: wrongArAcc.id },
      data: { accountId: arAcc.id, contactId: client.id }
    });
  }

  // Fix Payment Receipt lines
  for (const rcptRef of ['RCPT-2026-0006', 'RCPT-2026-0005']) {
    const rcptJE = await prisma.journalEntry.findFirst({ where: { reference: { endsWith: rcptRef } } });
    if (rcptJE && generalArAcc) {
      await prisma.journalLine.updateMany({
        where: { journalEntryId: rcptJE.id, accountId: generalArAcc.id },
        data: { accountId: arAcc.id, contactId: client.id }
      });
    }
  }

  console.log("Patched existing journal lines!");
}
patch();
