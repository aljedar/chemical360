const { PrismaClient } = require('@prisma/client')

const prisma = new PrismaClient()

async function main() {
  console.log("Seeding dummy accounts...")

  const accounts = [
    // ASSETS
    { accountNumber: "1001", name: "Cash in Hand", type: "ASSET", subType: "CURRENT_ASSET" },
    { accountNumber: "1002", name: "Bank Account", type: "ASSET", subType: "CURRENT_ASSET" },
    { accountNumber: "1100", name: "Accounts Receivable (Debtors)", type: "ASSET", subType: "CURRENT_ASSET" },
    { accountNumber: "1200", name: "Inventory", type: "ASSET", subType: "CURRENT_ASSET" },

    // LIABILITIES
    { accountNumber: "2001", name: "Accounts Payable (Creditors)", type: "LIABILITY", subType: "CURRENT_LIABILITY" },
    { accountNumber: "2100", name: "VAT Payable", type: "LIABILITY", subType: "CURRENT_LIABILITY" },

    // EQUITY
    { accountNumber: "3000", name: "Retained Earnings", type: "EQUITY" },

    // REVENUE
    { accountNumber: "4000", name: "Sales Revenue", type: "REVENUE" },

    // EXPENSES
    { accountNumber: "5000", name: "Cost of Goods Sold (COGS)", type: "EXPENSE", subType: "COST_OF_SALES" },
    { accountNumber: "6000", name: "General Expenses", type: "EXPENSE" },
  ]

  for (const acc of accounts) {
    await prisma.ledgerAccount.upsert({
      where: { accountNumber: acc.accountNumber },
      update: {},
      create: {
        accountNumber: acc.accountNumber,
        name: acc.name,
        type: acc.type,
        subType: acc.subType,
        isActive: true,
      }
    })
  }

  console.log("Accounts seeded successfully.")
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
