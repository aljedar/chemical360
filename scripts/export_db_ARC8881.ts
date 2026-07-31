import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function exportDatabaseARC8881() {
  console.log('🚀 Exporting full PostgreSQL Database snapshot for ARC8881...')

  const backupData: Record<string, any> = {}

  // Fetch all Prisma models
  backupData.users = await prisma.user.findMany()
  backupData.clients = await prisma.client.findMany()
  backupData.suppliers = await prisma.supplier.findMany()
  backupData.ledgerAccounts = await prisma.ledgerAccount.findMany()
  backupData.journalEntries = await prisma.journalEntry.findMany({ include: { lines: true } })
  backupData.journalLines = await prisma.journalLine.findMany()
  backupData.invoices = await prisma.invoice.findMany({ include: { items: true } })
  backupData.invoiceItems = await prisma.invoiceItem.findMany()
  backupData.purchaseOrders = await prisma.purchaseOrder.findMany({ include: { items: true, receipts: true } })
  backupData.purchaseOrderItems = await prisma.purchaseOrderItem.findMany()
  backupData.vendorBills = await prisma.vendorBill.findMany()
  backupData.vendorPayments = await prisma.vendorPayment.findMany()
  backupData.paymentReceipts = await prisma.paymentReceipt.findMany()
  backupData.quotations = await prisma.quotation.findMany()
  backupData.quotationItems = await prisma.quotationItem.findMany()
  backupData.deliveryOrders = await prisma.deliveryOrder.findMany({ include: { items: true } })
  backupData.deliveryOrderItems = await prisma.deliveryOrderItem.findMany()
  backupData.jobOrders = await prisma.jobOrder.findMany()
  backupData.enquiries = await prisma.enquiry.findMany()
  backupData.itemMasters = await prisma.itemMaster.findMany()
  backupData.stockMovements = await prisma.stockMovement.findMany()
  backupData.employees = await prisma.employee.findMany()
  backupData.auditLogs = await prisma.auditLog.findMany()

  const backupDir = path.join(process.cwd(), 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }

  const backupFilePath = path.join(backupDir, 'database_ARC8881.json')
  fs.writeFileSync(backupFilePath, JSON.stringify(backupData, null, 2), 'utf8')

  console.log(`✅ Database Export Complete! Saved to ${backupFilePath}`)
  console.log(`Summary of records exported:`)
  for (const [key, val] of Object.entries(backupData)) {
    console.log(`  - ${key}: ${Array.isArray(val) ? val.length : 0} records`)
  }
}

exportDatabaseARC8881().finally(() => prisma.$disconnect())
