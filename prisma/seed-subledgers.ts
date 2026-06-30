import { PrismaClient } from "@prisma/client"
import * as dotenv from "dotenv"
dotenv.config({ path: ".env.local" })

const prisma = new PrismaClient()

const accounts = [
  { accountNumber: "1100", name: "OFFICE FURNITURES & FIXTURES", type: "ASSET", subType: "FIXED_ASSET" },
  { accountNumber: "1200", name: "IB-FIXED DEPOSIT", type: "ASSET", subType: "CURRENT_ASSET" },
  { accountNumber: "1300", name: "MACHINERIES & EQUIPMENT", type: "ASSET", subType: "FIXED_ASSET" },
  { accountNumber: "1400", name: "CANTER PICK UP 2016 #44089", type: "ASSET", subType: "FIXED_ASSET" },
  { accountNumber: "1500", name: "OFFICE EQUIPMENT & TOOLS", type: "ASSET", subType: "FIXED_ASSET" },
  { accountNumber: "1600", name: "CASH ON HAND", type: "ASSET", subType: "CASH" },
  { accountNumber: "12020001", name: "Rak Bank", type: "ASSET", subType: "BANK" },
  { accountNumber: "12030001", name: "PDC RECEIVED", type: "ASSET", subType: "RECEIVABLE" },
  { accountNumber: "12050026", name: "AL Braiki Marble", type: "ASSET", subType: "RECEIVABLE" },
  { accountNumber: "12110022", name: "Al Mubda Althahabi Marble", type: "ASSET", subType: "RECEIVABLE" },
  { accountNumber: "12110038", name: "Palloran Marble (Machine)", type: "ASSET", subType: "RECEIVABLE" },
  { accountNumber: "12110041", name: "Royal Marble Factory L.L.C. (Machine)", type: "ASSET", subType: "RECEIVABLE" },
  { accountNumber: "12110053", name: "Gardinia Building Contracting LLC", type: "ASSET", subType: "RECEIVABLE" },
  { accountNumber: "12280006", name: "PREPAID EXP- Trade License Fee", type: "ASSET", subType: "PREPAID" },
  { accountNumber: "22040001", name: "Crown Real Estate ( UAQ )", type: "LIABILITY", subType: "PAYABLE" },
  { accountNumber: "29090001", name: "VAT - INPUT IMPORT/local", type: "LIABILITY", subType: "TAX" },
]

async function main() {
  console.log("Seeding Client Excel Accounts...")

  for (const acc of accounts) {
    await prisma.ledgerAccount.upsert({
      where: { accountNumber: acc.accountNumber },
      update: {},
      create: acc,
    })
  }

  // Get two accounts to create dummy transactions for testing PDF
  const alBraiki = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "12050026" } })
  const rakBank = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "12020001" } })

  if (alBraiki && rakBank) {
    // Check if we already have journals for AL Braiki to avoid duplicates
    const existing = await prisma.journalLine.findFirst({ where: { accountId: alBraiki.id } })
    if (!existing) {
      console.log("Generating dummy transactions for AL Braiki Marble to test the PDF...")
      
      // Opening Balance equivalent (e.g. 1 month ago)
      const date1 = new Date()
      date1.setDate(date1.getDate() - 30)
      
      await prisma.journalEntry.create({
        data: {
          date: date1,
          reference: "OB-001",
          description: "Opening Balance Brought Forward",
          lines: {
            create: [
              { accountId: alBraiki.id, debit: 15000, credit: 0, description: "Opening Balance" },
              { accountId: rakBank.id, debit: 0, credit: 15000, description: "Opening Balance Offset" }
            ]
          }
        }
      })

      // Invoice a few days ago
      const date2 = new Date()
      date2.setDate(date2.getDate() - 15)
      
      await prisma.journalEntry.create({
        data: {
          date: date2,
          reference: "INV-26-104",
          description: "Sales Invoice #104",
          lines: {
            create: [
              { accountId: alBraiki.id, debit: 5500, credit: 0, description: "Marble Supply" },
              { accountId: rakBank.id, debit: 0, credit: 5500, description: "Sales Offset" }
            ]
          }
        }
      })

      // Payment Received today
      const date3 = new Date()
      
      await prisma.journalEntry.create({
        data: {
          date: date3,
          reference: "PR-26-089",
          description: "Payment Received via Cheque",
          lines: {
            create: [
              { accountId: rakBank.id, debit: 10000, credit: 0, description: "Bank Deposit" },
              { accountId: alBraiki.id, debit: 0, credit: 10000, description: "Payment applied to account" }
            ]
          }
        }
      })
    }
  }

  console.log("Seeding complete.")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
