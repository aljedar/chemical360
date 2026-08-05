const fs = require('fs');

// 1. Update invoice.ts
const invoicePath = 'src/app/actions/invoice.ts';
let invoiceContent = fs.readFileSync(invoicePath, 'utf8').replace(/\r\n/g, '\n');

const oldReviseTaxInvoice = `  const isIssued = ["ISSUED", "SENT", "APPROVED", "PAID"].includes(existing.status)
  const newRevision = isIssued ? existing.revision + 1 : existing.revision`;

const newReviseTaxInvoice = `  const isEverApprovedOrIssued = ["ISSUED", "SENT", "APPROVED", "AUTHORIZED", "PAID"].includes(existing.status) || !!existing.authorizedBySignature
  const newRevision = isEverApprovedOrIssued ? existing.revision + 1 : existing.revision
  const resetSignatures = isEverApprovedOrIssued && !updates.authorizedBySignature`;

if (invoiceContent.includes(oldReviseTaxInvoice)) {
  invoiceContent = invoiceContent.replace(oldReviseTaxInvoice, newReviseTaxInvoice);
  
  const oldUpdateData = `      authorizedByName: updates.authorizedByName,
      authorizedBySignature: updates.authorizedBySignature,`;
  const newUpdateData = `      authorizedByName: resetSignatures ? null : (updates.authorizedByName !== undefined ? updates.authorizedByName : existing.authorizedByName),
      authorizedBySignature: resetSignatures ? null : (updates.authorizedBySignature !== undefined ? updates.authorizedBySignature : existing.authorizedBySignature),
      ...(resetSignatures ? { status: "DRAFT" } : {}),`;

  if (invoiceContent.includes(oldUpdateData)) {
    invoiceContent = invoiceContent.replace(oldUpdateData, newUpdateData);
  }
  fs.writeFileSync(invoicePath, invoiceContent, 'utf8');
  console.log('✓ Successfully updated reviseTaxInvoice in invoice.ts');
} else {
  console.log('Notice: oldReviseTaxInvoice pattern not found or already patched');
}

// 2. Update quotation.ts
const quotePath = 'src/app/actions/quotation.ts';
let quoteContent = fs.readFileSync(quotePath, 'utf8').replace(/\r\n/g, '\n');

const oldModifyQuote = `        submittedBy: session?.user?.email,
        quotationNumber: oldQuotation.quotationNumber ? \`\${oldQuotation.quotationNumber.split(' REV')[0]} REV\${oldQuotation.version}\` : undefined,`;

const newModifyQuote = `        submittedBy: session?.user?.email,
        preparedBySignature: null,
        approvedBy: null,
        approvedBySignature: null,
        quotationNumber: oldQuotation.quotationNumber ? \`\${oldQuotation.quotationNumber.split(' REV')[0]} REV\${oldQuotation.version}\` : undefined,`;

if (quoteContent.includes(oldModifyQuote)) {
  quoteContent = quoteContent.replace(oldModifyQuote, newModifyQuote);
  fs.writeFileSync(quotePath, quoteContent, 'utf8');
  console.log('✓ Successfully updated modifyQuotation in quotation.ts');
} else {
  console.log('Notice: oldModifyQuote pattern not found or already patched');
}
