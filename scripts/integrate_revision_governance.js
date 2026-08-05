const fs = require('fs');

// 1. Integrate into procurement.ts
const procPath = 'src/app/actions/procurement.ts';
let procContent = fs.readFileSync(procPath, 'utf8').replace(/\r\n/g, '\n');

if (!procContent.includes('evaluateDocumentRevisionState')) {
  procContent = `import { evaluateDocumentRevisionState } from "@/lib/revision-governance"\n` + procContent;
}

const oldProcUpdate = `      const existingPO = await tx.purchaseOrder.findUnique({ where: { id } });
      const isEverApprovedOrBilled = ['APPROVED', 'BILLED', 'SENT_FOR_APPROVAL'].includes(existingPO?.controlStatus || '');
      
      let newRevision = existingPO?.revision || 0;
      let newControlStatus = existingPO?.controlStatus || 'DRAFT';
      let authBy = data.authorizedBy !== undefined ? data.authorizedBy : (existingPO?.authorizedBy || null);
      let authSig = data.authorizedBySignature !== undefined ? data.authorizedBySignature : (existingPO?.authorizedBySignature || null);
      let appBy = existingPO?.approvedBy || null;
      let appSig = existingPO?.approvedBySignature || null;

      // If it was approved/billed, bump revision, drop to DRAFT for re-approval, clear all signatures
      if (isEverApprovedOrBilled) {
        newRevision += 1;
        newControlStatus = 'DRAFT';
        authBy = null;
        authSig = null;
        appBy = null;
        appSig = null;
      }`;

const newProcUpdate = `      const existingPO = await tx.purchaseOrder.findUnique({ where: { id } });
      const gov = evaluateDocumentRevisionState({
        controlStatus: existingPO?.controlStatus,
        revision: existingPO?.revision,
        authorizedBy: existingPO?.authorizedBy,
        authorizedBySignature: existingPO?.authorizedBySignature,
        approvedBy: existingPO?.approvedBy,
        approvedBySignature: existingPO?.approvedBySignature,
        deliveryStatus: existingPO?.deliveryStatus
      });
      
      let newRevision = gov.nextRevision;
      let newControlStatus = gov.isApprovedOrIssued ? 'DRAFT' : (existingPO?.controlStatus || 'DRAFT');
      let authBy = gov.isApprovedOrIssued ? null : (data.authorizedBy !== undefined ? data.authorizedBy : (existingPO?.authorizedBy || null));
      let authSig = gov.isApprovedOrIssued ? null : (data.authorizedBySignature !== undefined ? data.authorizedBySignature : (existingPO?.authorizedBySignature || null));
      let appBy = gov.isApprovedOrIssued ? null : (existingPO?.approvedBy || null);
      let appSig = gov.isApprovedOrIssued ? null : (existingPO?.approvedBySignature || null);`;

if (procContent.includes(oldProcUpdate)) {
  procContent = procContent.replace(oldProcUpdate, newProcUpdate);
  fs.writeFileSync(procPath, procContent, 'utf8');
  console.log('✓ Successfully integrated revision-governance into procurement.ts');
}

// 2. Integrate into invoice.ts
const invoicePath = 'src/app/actions/invoice.ts';
let invoiceContent = fs.readFileSync(invoicePath, 'utf8').replace(/\r\n/g, '\n');

if (!invoiceContent.includes('evaluateDocumentRevisionState')) {
  invoiceContent = `import { evaluateDocumentRevisionState } from "@/lib/revision-governance"\n` + invoiceContent;
}

const oldInvoiceUpdate = `  const isEverApprovedOrIssued = ["ISSUED", "SENT", "APPROVED", "AUTHORIZED", "PAID"].includes(existing.status) || !!existing.authorizedBySignature
  const newRevision = isEverApprovedOrIssued ? existing.revision + 1 : existing.revision
  const resetSignatures = isEverApprovedOrIssued && !updates.authorizedBySignature`;

const newInvoiceUpdate = `  const gov = evaluateDocumentRevisionState({
    status: existing.status,
    revision: existing.revision,
    authorizedByName: existing.authorizedByName,
    authorizedBySignature: existing.authorizedBySignature
  });
  const newRevision = gov.nextRevision;
  const resetSignatures = gov.isApprovedOrIssued && !updates.authorizedBySignature;`;

if (invoiceContent.includes(oldInvoiceUpdate)) {
  invoiceContent = invoiceContent.replace(oldInvoiceUpdate, newInvoiceUpdate);
  fs.writeFileSync(invoicePath, invoiceContent, 'utf8');
  console.log('✓ Successfully integrated revision-governance into invoice.ts');
}
