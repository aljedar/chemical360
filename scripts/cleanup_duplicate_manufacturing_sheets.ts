import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function cleanupDuplicateSheets() {
  console.log('🔍 Auditing Manufacturing Sheets in Database...')

  const sheets = await prisma.manufacturingSheet.findMany({
    orderBy: { sheetNumber: 'asc' }
  })

  console.log(`Found ${sheets.length} manufacturing sheets:`)
  for (const s of sheets) {
    console.log(`  • [${s.id}] Code: ${s.sheetNumber} | Rev: ${s.revision} | Status: ${s.status} | ItemId: ${s.itemMasterId}`)
  }

  // Delete duplicate test sheets MSHT-004 and MSHT-005 if created as test duplicates
  const toDelete = sheets.filter(s => ['MSHT-004', 'MSHT-005'].includes(s.sheetNumber))

  for (const d of toDelete) {
    await prisma.manufacturingSheet.delete({ where: { id: d.id } })
    console.log(`✅ Deleted duplicate test sheet ${d.sheetNumber}`)
  }
}

cleanupDuplicateSheets().finally(() => prisma.$disconnect())
