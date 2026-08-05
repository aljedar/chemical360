const fs = require('fs');

const procPath = 'src/app/actions/procurement.ts';
let procContent = fs.readFileSync(procPath, 'utf8').replace(/\r\n/g, '\n');

const oldUpdateLogic = `      const existingPO = await tx.purchaseOrder.findUnique({ where: { id } });
      const wasApproved = existingPO?.controlStatus === 'APPROVED' || existingPO?.controlStatus === 'SENT_FOR_APPROVAL';
      
      let newRevision = existingPO?.revision || 0;
      let newControlStatus = existingPO?.controlStatus || 'DRAFT';
      let authBy = data.authorizedBy || existingPO?.authorizedBy || null;
      let authSig = data.authorizedBySignature || existingPO?.authorizedBySignature || null;

      // If it was already approved, we force a revision bump, drop to DRAFT, and clear the signature.
      if (wasApproved) {
        newRevision += 1;
        newControlStatus = 'DRAFT';
        authBy = null;
        authSig = null;
      }

      // 1. Update PO core data
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          ...(data.date ? { createdAt: new Date(data.date) } : {}),
          supplierId: data.supplierId,
          jobOrderId: data.jobOrderId || null,
          type: data.type || "JOB_ORDER",
          totalCost,
          controlStatus: newControlStatus as any,
          deliveryStatus: 'PENDING',
          paymentTerms: data.paymentTerms || null,
          leadTime: data.leadTime || null,
          generalRemarks: data.generalRemarks || null,
          authorizedBy: authBy,
          authorizedBySignature: authSig,
          revision: newRevision,
          updatedAt: new Date()
        }
      })`;

const newUpdateLogic = `      const existingPO = await tx.purchaseOrder.findUnique({ where: { id } });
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
      }

      // 1. Update PO core data (PRESERVES existing deliveryStatus)
      await tx.purchaseOrder.update({
        where: { id },
        data: {
          ...(data.date ? { createdAt: new Date(data.date) } : {}),
          supplierId: data.supplierId,
          jobOrderId: data.jobOrderId || null,
          type: data.type || "JOB_ORDER",
          totalCost,
          controlStatus: newControlStatus as any,
          deliveryStatus: existingPO?.deliveryStatus || 'PENDING',
          paymentTerms: data.paymentTerms || null,
          leadTime: data.leadTime || null,
          generalRemarks: data.generalRemarks || null,
          authorizedBy: authBy,
          authorizedBySignature: authSig,
          approvedBy: appBy,
          approvedBySignature: appSig,
          revision: newRevision,
          updatedAt: new Date()
        }
      })`;

if (procContent.includes(oldUpdateLogic)) {
  procContent = procContent.replace(oldUpdateLogic, newUpdateLogic);
  fs.writeFileSync(procPath, procContent, 'utf8');
  console.log('✓ Successfully updated updatePurchaseOrder in procurement.ts with proper revision bump, signature clearing & deliveryStatus preservation');
} else {
  console.log('Error: oldUpdateLogic pattern not found in procurement.ts');
}
