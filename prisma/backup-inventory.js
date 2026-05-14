const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function backup() {
  console.log('🚀 Starting Full Backup: TILL INVENTORY');
  
  const backupData = {};
  const models = [
    'user',
    'client',
    'contact',
    'enquiry',
    'quotation',
    'quotationItem',
    'auditLog',
    'jobOrder',
    'bOQItem',
    'supplier',
    'supplierAudit',
    'purchaseOrder',
    'purchaseOrderItem',
    'goodsReceiptNotice',
    'gRNItem',
    'stockBatch',
    'materialIssueNotice',
    'mINItem',
    'stockAdjustment',
    'adjustmentItem',
    'stockMovement',
    'invoice',
    'itemMaster',
    'manufacturingSheet',
    'manufacturingSheetSubAssembly',
    'manufacturingSheetOperation',
    'manufacturingSheetOutsourced',
    'manufacturingSheetBOQ',
    'itemBOQ',
    'itemOperation',
    'chatMessage'
  ];

  for (const model of models) {
    try {
      console.log(`📦 Backing up ${model}...`);
      backupData[model] = await prisma[model].findMany();
    } catch (error) {
      console.error(`❌ Failed to backup ${model}:`, error.message);
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `TILL_INVENTORY_BACKUP_${timestamp}.json`;
  const filePath = path.join(process.cwd(), 'backups', filename);

  if (!fs.existsSync(path.join(process.cwd(), 'backups'))) {
    fs.mkdirSync(path.join(process.cwd(), 'backups'));
  }

  fs.writeFileSync(filePath, JSON.stringify(backupData, null, 2));
  
  console.log(`✅ Backup completed successfully!`);
  console.log(`📄 File saved to: ${filePath}`);
  
  await prisma.$disconnect();
}

backup();
