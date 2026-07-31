import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function exportDatabase() {
  console.log('🚀 Exporting full database snapshot for ARC8882...')

  const backupData: Record<string, any> = {
    exportDate: new Date().toISOString(),
    backupTag: 'ARC8882',
    clients: await prisma.client.findMany(),
    suppliers: await prisma.supplier.findMany(),
    contacts: await prisma.contact.findMany(),
    enquiries: await prisma.enquiry.findMany(),
    quotations: await prisma.quotation.findMany(),
    quotationItems: await prisma.quotationItem.findMany(),
    jobOrders: await prisma.jobOrder.findMany(),
    jobOrderItems: await prisma.jobOrderItem.findMany(),
    deliveryOrders: await prisma.deliveryOrder.findMany(),
    deliveryOrderItems: await prisma.deliveryOrderItem.findMany(),
    invoices: await prisma.invoice.findMany(),
    invoiceItems: await prisma.invoiceItem.findMany(),
    purchaseOrders: await prisma.purchaseOrder.findMany(),
    purchaseOrderItems: await prisma.purchaseOrderItem.findMany(),
    goodsReceiptNotices: await prisma.goodsReceiptNotice.findMany(),
    vendorBills: await prisma.vendorBill.findMany(),
    paymentReceipts: await prisma.paymentReceipt.findMany(),
    vendorPayments: await prisma.vendorPayment.findMany(),
    ledgerAccounts: await prisma.ledgerAccount.findMany(),
    journalEntries: await prisma.journalEntry.findMany({ include: { lines: true } }),
    itemMasters: await prisma.itemMaster.findMany(),
    manufacturingSheets: await prisma.manufacturingSheet.findMany(),
    employees: await prisma.employee.findMany(),
    auditLogs: await prisma.auditLog.findMany(),
    sequenceConfigs: await prisma.sequenceConfig.findMany()
  }

  const exportPath = path.join(process.cwd(), 'scripts', 'db_export_ARC8882.json')
  fs.writeFileSync(exportPath, JSON.stringify(backupData, null, 2), 'utf8')
  console.log(`✅ Database export successfully saved to ${exportPath}`)
}

exportDatabase().catch(err => {
  console.error("Export error:", err);
  process.exit(1);
}).finally(() => prisma.$disconnect())
