import { PrismaClient, Prisma } from '@prisma/client'
import fs from 'fs/promises'
import path from 'path'

const prisma = new PrismaClient()

async function backupDatabase() {
  console.log('Starting full database backup...')
  
  const backup: Record<string, any[]> = {}
  
  // Get all model names from Prisma DMMF
  const models = Prisma.dmmf.datamodel.models.map(m => m.name)
  
  for (const model of models) {
    console.log(`Backing up ${model}...`)
    // Convert model name to prisma client property (e.g., 'User' -> 'user')
    const delegate = model.charAt(0).toLowerCase() + model.slice(1)
    
    try {
      // @ts-ignore
      const records = await prisma[delegate].findMany()
      backup[model] = records
      console.log(`  -> Saved ${records.length} records.`)
    } catch (e: any) {
      console.warn(`  -> Failed to backup ${model}: ${e.message}`)
    }
  }

  const outputPath = path.join(process.cwd(), 'ARC83-database-backup.json')
  await fs.writeFile(outputPath, JSON.stringify(backup, null, 2))
  
  console.log(`\nBackup successfully saved to ${outputPath}`)
  await prisma.$disconnect()
}

backupDatabase().catch(e => {
  console.error(e)
  process.exit(1)
})
