const fs = require('fs');
const file = 'src/app/actions/accounting.ts';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const oldCode = `  // ── Look up accounts by code (immune to name changes after seeding) ────────
  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under INVENTORY group
  });
  // VAT Purchase (Input VAT) — using dedicated 29090005 (VAT PURCHASE / INPUT REC) account
  const vatPurchaseAcc = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '29090005' }
  });
  const apAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under CREDITORS group
  });

  if (!inventoryAcc || !apAcc) {`;

const newCode = `  // ── Look up accounts by code (immune to name changes after seeding) ────────
  let targetDebitAccount: any = null;
  if (bill.accountId) {
    const specifiedAcc = await prisma.ledgerAccount.findUnique({ where: { id: bill.accountId } });
    if (specifiedAcc) {
      if (specifiedAcc.isControlAccount) {
        const childAcc = await prisma.ledgerAccount.findFirst({
          where: { parentId: specifiedAcc.id, isActive: true },
          orderBy: { accountNumber: 'asc' }
        });
        targetDebitAccount = childAcc || specifiedAcc;
      } else {
        targetDebitAccount = specifiedAcc;
      }
    }
  }

  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under INVENTORY group
  });
  if (!targetDebitAccount) {
    targetDebitAccount = inventoryAcc;
  }

  // VAT Purchase (Input VAT) — using dedicated 29090005 (VAT PURCHASE / INPUT REC) account
  const vatPurchaseAcc = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '29090005' }
  });
  const apAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under CREDITORS group
  });

  if (!inventoryAcc || !apAcc) {`;

if (content.includes(oldCode)) {
  content = content.replace(oldCode, newCode);
  fs.writeFileSync(file, content, 'utf8');
  console.log('✓ Successfully patched generateVendorBillJournalEntry with CRLF normalization');
} else {
  console.log('Error: oldCode pattern not found in normalized content');
}
