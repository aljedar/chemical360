import { PrismaClient } from '@prisma/client'
import * as fs from 'fs'
import * as path from 'path'

const prisma = new PrismaClient()

async function exportData() {
  console.log('Starting full database export for "TILL CHAT"...')
  
  const data = {
    backupName: "TILL CHAT",
    timestamp: new Date().toISOString(),
    itemMaster: await prisma.itemMaster.findMany({ include: { stockBatches: true } }),
    stockMovement: await prisma.stockMovement.findMany(),
    goodsReceiptNotice: await prisma.goodsReceiptNotice.findMany({ include: { items: true } }),
    materialIssueNotice: await prisma.materialIssueNotice.findMany({ include: { items: true } }),
    stockAdjustment: await prisma.stockAdjustment.findMany({ include: { items: true } }),
    supplier: await prisma.supplier.findMany(),
    purchaseOrder: await prisma.purchaseOrder.findMany({ include: { items: true } }),
    chatMessage: await prisma.chatMessage.findMany(),
    user: await prisma.user.findMany()
  }

  const backupDir = path.join(process.cwd(), 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir)
  }

  const filePath = path.join(backupDir, 'TILL_CHAT.json')
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2))
  
  console.log(`Backup successfully saved to: ${filePath}`)
  console.log(`Total records exported:`)
  Object.entries(data).forEach(([key, val]) => {
    if (Array.isArray(val)) {
      console.log(`- ${key}: ${val.length}`)
    }
  })
}

exportData()
  .catch(e => {
    console.error('Backup failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
