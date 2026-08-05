import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function remove1208Account() {
  console.log('Removing main category 1208 (VAT RECEIVABLE) from Chart of Accounts…')

  const acc1208 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '1208' }
  })

  if (!acc1208) {
    console.log('Account 1208 not found or already deleted.')
    return
  }

  // Delete sub-accounts under 1208 if any
  await prisma.ledgerAccount.deleteMany({
    where: { parentId: acc1208.id }
  })

  // Delete main category 1208
  await prisma.ledgerAccount.delete({
    where: { id: acc1208.id }
  })

  console.log('  ✓ Account 1208 — VAT RECEIVABLE (INPUT VAT) successfully deleted.')
}

remove1208Account().finally(() => prisma.$disconnect())
