import { PrismaClient, Prisma } from '@prisma/client'
import fs from 'fs/promises'
import path from 'path'

const prisma = new PrismaClient()

async function restoreDatabase() {
  console.log('Starting full database restore from backup...')
  
  const inputPath = path.join(process.cwd(), 'ARC83-database-backup.json')
  const backupData = JSON.parse(await fs.readFile(inputPath, 'utf8'))
  
  const models = Prisma.dmmf.datamodel.models.map(m => m.name)
  
  // NOTE: Depending on foreign key constraints, the order of restoration matters.
  // For a brute force approach, we disable foreign key checks temporarily if possible.
  // Since we are using Neon (Postgres), we can try to restore directly, 
  // but if it fails due to FKs, you may need to order models correctly.
  
  for (const model of models) {
    if (!backupData[model] || backupData[model].length === 0) continue;
    
    console.log(`Restoring ${model} (${backupData[model].length} records)...`)
    const delegate = model.charAt(0).toLowerCase() + model.slice(1)
    
    try {
      // @ts-ignore
      await prisma[delegate].createMany({
        data: backupData[model],
        skipDuplicates: true // Prevents crashing if data already exists
      })
      console.log(`  -> Restored successfully.`)
    } catch (e: any) {
      console.warn(`  -> Failed to restore ${model}: ${e.message}`)
    }
  }

  console.log(`\nRestore complete!`)
  await prisma.$disconnect()
}

restoreDatabase().catch(e => {
  console.error(e)
  process.exit(1)
})
