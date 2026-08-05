const fs = require('fs');
const file = 'src/app/actions/accounting.ts';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

// Update generateInvoiceJournalEntry arAcc resolution
const oldArBlock = `  let arAcc = null;
  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (client && client.clientCode) {
      arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
    }
  }
  if (!arAcc) {
    arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }          // first child under DEBTORS group
    });
  }`;

const newArBlock = `  let arAcc = null;
  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (client) {
      if (client.clientCode) {
        arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
      }
      if (!arAcc) {
        arAcc = await prisma.ledgerAccount.findFirst({
          where: {
            parentId: { not: null },
            type: 'ASSET',
            isActive: true,
            OR: [
              { name: { equals: client.name, mode: 'insensitive' } },
              { name: { contains: client.name, mode: 'insensitive' } }
            ]
          }
        });
      }
    }
  }
  if (!arAcc) {
    arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }          // first child under DEBTORS group
    });
  }`;

if (content.includes(oldArBlock)) {
  content = content.replace(oldArBlock, newArBlock);
  console.log('✓ Successfully updated AR account resolution in generateInvoiceJournalEntry');
}

// Update generateCreditNoteJournalEntry arAcc resolution
const oldCnArBlock = `  let arAcc = null;
  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (client && client.clientCode) {
      arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
    }
  }
  if (!arAcc) {
    arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
  }`;

const newCnArBlock = `  let arAcc = null;
  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (client) {
      if (client.clientCode) {
        arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
      }
      if (!arAcc) {
        arAcc = await prisma.ledgerAccount.findFirst({
          where: {
            parentId: { not: null },
            type: 'ASSET',
            isActive: true,
            OR: [
              { name: { equals: client.name, mode: 'insensitive' } },
              { name: { contains: client.name, mode: 'insensitive' } }
            ]
          }
        });
      }
    }
  }
  if (!arAcc) {
    arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
  }`;

if (content.includes(oldCnArBlock)) {
  content = content.replace(oldCnArBlock, newCnArBlock);
  console.log('✓ Successfully updated AR account resolution in generateCreditNoteJournalEntry');
}

fs.writeFileSync(file, content, 'utf8');
