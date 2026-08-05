const fs = require('fs');
const file = 'src/app/actions/accounting.ts';
let content = fs.readFileSync(file, 'utf8');

const target = `  // Safety net: validate the lines we are about to post
  // ── Look up accounts by code (immune to name changes after seeding) ────────`;

const replacement = `  // Safety net: validate the lines we are about to post
  // ── Resolve Debit Account for Vendor Bill (respects bill.accountId or falls back to Inventory) ──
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

  // ── Look up accounts by code (immune to name changes after seeding) ────────`;

if (content.includes(target)) {
  content = content.replace(target, replacement);

  // Add fallback if targetDebitAccount is null
  const targetFallback = `  if (!inventoryAcc || !apAcc) {`;
  const replacementFallback = `  if (!targetDebitAccount) {
    targetDebitAccount = inventoryAcc;
  }

  if (!inventoryAcc || !apAcc) {`;

  content = content.replace(targetFallback, replacementFallback);

  fs.writeFileSync(file, content, 'utf8');
  console.log('✓ Successfully updated targetDebitAccount in accounting.ts');
} else {
  console.log('Target string not found');
}
