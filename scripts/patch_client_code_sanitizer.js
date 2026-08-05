const fs = require('fs');

// 1. Update src/lib/utils.ts
const utilsPath = 'src/lib/utils.ts';
let utilsContent = fs.readFileSync(utilsPath, 'utf8').replace(/\r\n/g, '\n');

const sanitizeFunc = `
export function sanitizeClientCode(code: string | null | undefined, clientName?: string | null): string {
  const trimmed = code ? code.trim() : ""
  // If code is numeric (e.g. 12050004) or empty, derive 3-letter uppercase prefix from client name
  if (!trimmed || /^\\d+$/.test(trimmed)) {
    if (!clientName) return "GEN"
    const words = clientName
      .trim()
      .split(/\\s+/)
      .filter(w => !['llc', 'l.l.c', 'inc', 'ltd', 'co', 'corp', 'fze', 'fz-llc', 'fzc', 'group', 'trading'].includes(w.toLowerCase()))
    if (words.length >= 3) return (words[0][0] + words[1][0] + words[2][0]).toUpperCase()
    if (words.length === 2) return (words[0].slice(0, 2) + words[1][0]).toUpperCase()
    if (words.length === 1 && words[0].length >= 3) return words[0].slice(0, 3).toUpperCase()
    return "GEN"
  }
  return trimmed.toUpperCase()
}
`;

if (!utilsContent.includes('sanitizeClientCode')) {
  utilsContent += sanitizeFunc;
  fs.writeFileSync(utilsPath, utilsContent, 'utf8');
  console.log('✓ Successfully added sanitizeClientCode to utils.ts');
}

// 2. Update src/app/actions/job-order.ts
const joPath = 'src/app/actions/job-order.ts';
let joContent = fs.readFileSync(joPath, 'utf8').replace(/\r\n/g, '\n');

if (!joContent.includes('sanitizeClientCode')) {
  joContent = `import { sanitizeClientCode } from "@/lib/utils";\n` + joContent;
}

const oldJoBlock = `    if (q) {
      resolvedClientId = q.enquiry.clientId
      if (q.enquiry.client.clientCode) clientCode = q.enquiry.client.clientCode
      if (!finalPurchaseOrder && q.clientPurchaseOrder) finalPurchaseOrder = q.clientPurchaseOrder
    }
  } else if (data.clientId) {
    const c = await prisma.client.findUnique({ where: { id: data.clientId } })
    if (c?.clientCode) clientCode = c.clientCode
  }`;

const newJoBlock = `    if (q) {
      resolvedClientId = q.enquiry.clientId
      clientCode = sanitizeClientCode(q.enquiry.client.clientCode, q.enquiry.client.name)
      if (!finalPurchaseOrder && q.clientPurchaseOrder) finalPurchaseOrder = q.clientPurchaseOrder
    }
  } else if (data.clientId) {
    const c = await prisma.client.findUnique({ where: { id: data.clientId } })
    if (c) {
      clientCode = sanitizeClientCode(c.clientCode, c.name)
    }
  }`;

if (joContent.includes(oldJoBlock)) {
  joContent = joContent.replace(oldJoBlock, newJoBlock);
  fs.writeFileSync(joPath, joContent, 'utf8');
  console.log('✓ Successfully updated createJobOrder in job-order.ts');
} else {
  console.log('Notice: oldJoBlock pattern matching check in job-order.ts');
}
