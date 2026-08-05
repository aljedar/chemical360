const fs = require('fs');
const file = 'src/app/actions/accounting.ts';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

const oldApBlock = `  const apAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under CREDITORS group
  });`;

const newApBlock = `  // ── Resolve Accounts Payable Account for Supplier (Matches Vendor Name or Supplier ID) ──
  let apAcc: any = null;
  const vendorSearchName = bill.vendorName || bill.supplier?.name;
  if (vendorSearchName) {
    apAcc = await prisma.ledgerAccount.findFirst({
      where: {
        parentId: { not: null },
        type: 'LIABILITY',
        isActive: true,
        OR: [
          { name: { equals: vendorSearchName, mode: 'insensitive' } },
          { name: { contains: vendorSearchName, mode: 'insensitive' } }
        ]
      }
    });
  }

  if (!apAcc) {
    apAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }                      // first child under CREDITORS group
    });
  }`;

if (content.includes(oldApBlock)) {
  content = content.replace(oldApBlock, newApBlock);
  fs.writeFileSync(file, content, 'utf8');
  console.log('✓ Successfully updated apAcc resolution in accounting.ts');
} else {
  console.log('Error: oldApBlock pattern not found in accounting.ts');
}
