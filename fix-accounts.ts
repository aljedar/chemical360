import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  const creditorsAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "2100" }
  })
  
  if (creditorsAcc) {
    await prisma.ledgerAccount.updateMany({
      where: { accountNumber: { in: ['22050001', '22050002'] } },
      data: { parentId: creditorsAcc.id }
    })
    console.log("Updated parent for old creditor accounts to 2100.")
    
    // Also ensure 2100 is marked as a Control Account
    await prisma.ledgerAccount.update({
      where: { id: creditorsAcc.id },
      data: { isControlAccount: true }
    })
    console.log("Set 2100 as Control Account.")
  }
}

main().finally(async () => {
  await prisma.$disconnect()
})
