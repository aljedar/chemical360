const fs = require('fs');
const file = 'src/app/actions/accounting.ts';
let content = fs.readFileSync(file, 'utf8');

const targetStr = `  // ── Look up accounts by code (immune to name changes after seeding) ────────
  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under INVENTORY group
  });`;

const replacementStr = `  // ── Resolve Debit Account for Vendor Bill (respects bill.accountId or falls back to Inventory) ──
  let targetDebitAccount = null;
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
  }`;

content = content.replace(targetStr, replacementStr);

// Replace accountId: inventoryAcc.id in Line 1
content = content.replace(
  `accountId:   inventoryAcc.id,`,
  `accountId:   targetDebitAccount.id,`
);

content = content.replace(
  `description: \`Inventory — \${bill.billNumber} (\${bill.vendorName})\`,`,
  `description: \`\${targetDebitAccount.name} — \${bill.billNumber} (\${bill.vendorName})\`,`
);

fs.writeFileSync(file, content, 'utf8');
console.log('✓ Successfully patched generateVendorBillJournalEntry in accounting.ts');
