import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixPO007Journal() {
  console.log('🚀 Fixing Journal Entry for PO JSF/PO/26/007 (Bill 37098)...')

  // Find target Machinery & Equipment account (11040001)
  const machineryAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '11040001' }
  })
  if (!machineryAcc) {
    throw new Error('Machinery & Equipment account (11040001) not found!')
  }

  // Find Vendor Bill 37098
  const bill = await prisma.vendorBill.findUnique({
    where: { billNumber: '37098' },
    include: { journalEntry: { include: { lines: true } } }
  })

  if (!bill || !bill.journalEntry) {
    throw new Error('Vendor Bill 37098 or its Journal Entry not found!')
  }

  console.log(`  Found Journal Entry ${bill.journalEntry.id} (Ref: ${bill.journalEntry.reference})`)

  // Line 1 is the debit line (debit: 233730)
  const debitLine = bill.journalEntry.lines.find(l => l.debit > 0 && l.debit === 233730)
  if (!debitLine) {
    throw new Error('Debit line of AED 233,730.00 not found on journal entry!')
  }

  // Update line to point to Machinery & Equipment account (11040001)
  await prisma.journalLine.update({
    where: { id: debitLine.id },
    data: {
      accountId: machineryAcc.id,
      description: `Machinery & Equipment — ${bill.billNumber} (${bill.vendorName})`
    }
  })

  console.log(`✅ Successfully updated Journal Line ${debitLine.id} to account ${machineryAcc.accountNumber} (${machineryAcc.name})`)
}

fixPO007Journal().finally(() => prisma.$disconnect())
