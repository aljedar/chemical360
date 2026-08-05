const fs = require('fs');

const vendorPath = 'src/app/actions/vendor.ts';
let vendorContent = fs.readFileSync(vendorPath, 'utf8').replace(/\r\n/g, '\n');

const oldApLookup = `  // ── AP account by name, not hardcoded number ───────────────────────────────
  const apAccount = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "Accounts Payable", mode: "insensitive" }, isActive: true }
  });
  if (!apAccount) throw new Error("Accounts Payable account not found in Chart of Accounts.");`;

const newApLookup = `  // ── Dynamic Supplier AP account resolution (Matches exact Supplier) ────────
  let apAccount: any = null;
  const vendorSearchName = bill.vendorName || bill.supplier?.name;
  if (vendorSearchName) {
    apAccount = await prisma.ledgerAccount.findFirst({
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

  if (!apAccount && bill.supplier?.supplierCode) {
    apAccount = await prisma.ledgerAccount.findUnique({
      where: { accountNumber: bill.supplier.supplierCode }
    });
  }

  if (!apAccount) {
    apAccount = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
  }
  if (!apAccount) throw new Error("Accounts Payable account not found in Chart of Accounts.");`;

if (vendorContent.includes(oldApLookup)) {
  vendorContent = vendorContent.replace(oldApLookup, newApLookup);
  fs.writeFileSync(vendorPath, vendorContent, 'utf8');
  console.log('✓ Successfully updated recordVendorPayment in vendor.ts with dynamic supplier AP resolution');
} else {
  console.log('Error: oldApLookup pattern not found in vendor.ts');
}
