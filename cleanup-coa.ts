import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  console.log("Renaming Accounts Payable...")
  await prisma.ledgerAccount.updateMany({
    where: { accountNumber: "2100" },
    data: { name: "CREDITORS (Accounts Payable)" }
  })

  console.log("Deleting test debtor/creditor ledger accounts...")
  const accountNumbersToDelete = [
    "12050001", "12050002", "12050003", "12050004", "12050005", "12050006", "22050002"
  ]

  for (const accNo of accountNumbersToDelete) {
    try {
      await prisma.ledgerAccount.deleteMany({
        where: { accountNumber: accNo }
      })
      console.log(`Deleted account ${accNo}`)
    } catch(e) {
      console.error(`Failed to delete ${accNo}`, e)
    }
  }
}
main().finally(() => prisma.$disconnect())
