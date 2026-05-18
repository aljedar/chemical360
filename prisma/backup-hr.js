const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function backup() {
  console.log('🚀 Starting Full System Backup: HR Phase');
  
  const backupData = {};
  const models = [
    'account',
    'session',
    'user',
    'verificationToken',
    'client',
    'contact',
    'enquiry',
    'quotationItem',
    'quotation',
    'auditLog',
    'jobOrder',
    'jobOrderItem',
    'deliveryOrder',
    'deliveryOrderItem',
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
    'fileStorage',
    'chatMessage',
    'employee',
    'employeeAddon',
    'leaveRequest'
  ];

  for (const model of models) {
    try {
      console.log(`📦 Backing up ${model}...`);
      // Use findMany to pull all records for the model
      if (prisma[model]) {
        backupData[model] = await prisma[model].findMany();
      } else {
        console.warn(`⚠️ Model "${model}" not found on prisma client.`);
      }
    } catch (error) {
      console.error(`❌ Failed to backup ${model}:`, error.message);
    }
  }

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  
  const backupsDir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir);
  }

  // Save as HR.json as requested
  const staticPath = path.join(backupsDir, 'HR.json');
  fs.writeFileSync(staticPath, JSON.stringify(backupData, null, 2));
  console.log(`✅ Static backup saved to: ${staticPath}`);

  // Save as timestamped backup for version safety
  const timestampedFilename = `HR_BACKUP_${timestamp}.json`;
  const timestampedPath = path.join(backupsDir, timestampedFilename);
  fs.writeFileSync(timestampedPath, JSON.stringify(backupData, null, 2));
  console.log(`✅ Timestamped backup saved to: ${timestampedPath}`);
  
  console.log(`🎉 Complete HR-integrated backup finished successfully!`);
  await prisma.$disconnect();
}

backup();
