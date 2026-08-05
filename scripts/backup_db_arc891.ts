import { PrismaClient } from "@prisma/client"
import fs from "fs"
import path from "path"

const prisma = new PrismaClient()

async function main() {
  const data: Record<string, any> = {}
  const models = [
    'user', 'client', 'supplier', 'itemMaster', 'purchaseOrder', 'vendorBill',
    'quotation', 'invoice', 'deliveryOrder', 'jobOrder', 'employee', 'employeeAuditLog',
    'employeeAddon', 'employeeAsset', 'employeeAllowance', 'leaveRequest',
    'journalEntry', 'journalLine', 'customerTransaction', 'sequenceConfig'
  ]

  for (const m of models) {
    try {
      if ((prisma as any)[m]) {
        data[m] = await (prisma as any)[m].findMany()
      }
    } catch (e: any) {
      console.log('Skipped model:', m, e.message)
    }
  }

  const backupDir = path.join(process.cwd(), 'backups')
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true })
  }

  const filename = path.join(backupDir, 'db_backup_ARC891.json')
  fs.writeFileSync(filename, JSON.stringify(data, null, 2))
  console.log('Database backup saved successfully to:', filename)
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect()
  })
