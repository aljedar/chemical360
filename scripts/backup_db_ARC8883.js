const { PrismaClient } = require('@prisma/client');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const BACKUP_NAME = 'ARC8883';
const BACKUP_DATE = new Date().toISOString().replace(/[:.]/g, '-');
const OUTPUT_DIR = `D:\\2 0 2 6\\A R C Bck 2026\\ARC8883`;

async function run() {
  console.log(`\n=== ARC ERP DATABASE BACKUP ===`);
  console.log(`Backup ID : ${BACKUP_NAME}`);
  console.log(`Timestamp : ${new Date().toLocaleString()}`);
  console.log(`Output    : ${OUTPUT_DIR}\n`);

  const keys = Object.keys(prisma).filter(k => !k.startsWith('_') && !k.startsWith('$'));
  const data = {};
  let totalRecords = 0;

  for (const k of keys) {
    try {
      if (typeof prisma[k]?.findMany === 'function') {
        data[k] = await prisma[k].findMany();
        totalRecords += data[k].length;
        console.log(`  ✓ ${k.padEnd(40)} ${data[k].length} records`);
      }
    } catch (e) {
      console.error(`  ✗ ${k}: ${e.message}`);
    }
  }

  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  const filename = `${BACKUP_NAME}_database_${BACKUP_DATE}.json`;
  const file = path.join(OUTPUT_DIR, filename);
  fs.writeFileSync(file, JSON.stringify({ 
    backup_id: BACKUP_NAME,
    created_at: new Date().toISOString(),
    total_tables: keys.length,
    total_records: totalRecords,
    data 
  }, null, 2));

  console.log(`\n✅ DATABASE BACKUP COMPLETE`);
  console.log(`   File    : ${file}`);
  console.log(`   Tables  : ${keys.length}`);
  console.log(`   Records : ${totalRecords}`);
  await prisma.$disconnect();
}

run().catch(e => {
  console.error('Backup failed:', e);
  process.exit(1);
});
