require('dotenv').config({ path: '.env' });
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_URL,
    },
  },
});

async function main() {
  console.log("Wiping accounting data to reset Chart of Accounts...");
  
  // Wipe in reverse dependency order
  await prisma.vendorPayment.deleteMany({});
  await prisma.paymentReceipt.deleteMany({});
  await prisma.vendorBill.deleteMany({});
  await prisma.journalLine.deleteMany({});
  await prisma.journalEntry.deleteMany({});
  await prisma.ledgerAccount.deleteMany({});
  
  console.log("Accounting tables completely wiped.");
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
