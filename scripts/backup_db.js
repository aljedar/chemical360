const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

async function run() {
  const keys = Object.keys(prisma).filter(k => !k.startsWith('_') && !k.startsWith('$'));
  const data = {};
  for (const k of keys) {
    try {
      if (typeof prisma[k]?.findMany === 'function') {
        data[k] = await prisma[k].findMany();
        console.log(`[Backup] ${k}: ${data[k].length} records`);
      }
    } catch (e) {
      console.error(`[Backup Error] ${k}:`, e.message);
    }
  }
  const dir = path.join(process.cwd(), 'backups');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const filename = `db_backup_ARC89_${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
  const file = path.join(dir, filename);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  console.log('FULL_BACKUP_CREATED: ' + file);
  await prisma.$disconnect();
}

run().catch(console.error);
