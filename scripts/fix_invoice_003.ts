import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixInvoice003() {
  console.log('Fixing Invoice JSF/TINV/26/003 AR line attribution...')

  const totalSolutionAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '12050004' }
  })

  const inv = await prisma.invoice.findFirst({
    where: { invoiceNumber: 'JSF/TINV/26/003' },
    include: { journalLines: true }
  })

  if (inv && totalSolutionAcc) {
    const drLine = inv.journalLines.find(l => l.debit > 0 && l.accountId !== totalSolutionAcc.id)
    if (drLine) {
      await prisma.journalLine.update({
        where: { id: drLine.id },
        data: {
          accountId: totalSolutionAcc.id,
          description: `AR — JSF/TINV/26/003 (Total Solution Industries LLC)`
        }
      })
      console.log(`✅ Reassigned Invoice JSF/TINV/26/003 AR line to [12050004] Total Solution Industries LLC`)
    }
  }
}

fixInvoice003().finally(() => prisma.$disconnect())
