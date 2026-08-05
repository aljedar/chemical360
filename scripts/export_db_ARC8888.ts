import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function exportFullDatabase() {
  console.log('🚀 Starting Full Database Export for ARC8888...')

  const backupDir = path.join(process.cwd(), 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }

  const exportData: Record<string, any> = {
    exportedAt: new Date().toISOString(),
    tag: 'ARC8888',
    tables: {}
  }

  // Fetch all main models in parallel/sequence
  console.log('  → Exporting Ledger Accounts...')
  exportData.tables.ledgerAccount = await prisma.ledgerAccount.findMany({ include: { journalLines: true } })

  console.log('  → Exporting Journal Entries...')
  exportData.tables.journalEntry = await prisma.journalEntry.findMany({ include: { lines: true } })

  console.log('  → Exporting Clients & Customers...')
  exportData.tables.client = await prisma.client.findMany()

  console.log('  → Exporting Suppliers...')
  exportData.tables.supplier = await prisma.supplier.findMany()

  console.log('  → Exporting Invoices & Payment Receipts...')
  exportData.tables.invoice = await prisma.invoice.findMany({ include: { items: true, paymentReceipts: true } })
  exportData.tables.paymentReceipt = await prisma.paymentReceipt.findMany()

  console.log('  → Exporting Vendor Bills & Vendor Payments...')
  exportData.tables.vendorBill = await prisma.vendorBill.findMany({ include: { items: true, payments: true } })
  exportData.tables.vendorPayment = await prisma.vendorPayment.findMany()

  console.log('  → Exporting Items & Stock...')
  exportData.tables.item = await prisma.item.findMany({ include: { stockMovements: true } })

  console.log('  → Exporting HR Employees...')
  exportData.tables.employee = await prisma.employee.findMany()

  console.log('  → Exporting Accounting Periods...')
  exportData.tables.accountingPeriod = await prisma.accountingPeriod.findMany()

  const backupFilePath = path.join(backupDir, 'ARC8888_db_backup.json')
  fs.writeFileSync(backupFilePath, JSON.stringify(exportData, null, 2), 'utf8')

  const stats = fs.statSync(backupFilePath)
  const sizeMB = (stats.size / (1024 * 1024)).toFixed(2)

  console.log(`✅ Database export complete!`)
  console.log(`📁 File saved to: ${backupFilePath}`)
  console.log(`📊 Size: ${sizeMB} MB`)
}

exportFullDatabase().finally(() => prisma.$disconnect())
