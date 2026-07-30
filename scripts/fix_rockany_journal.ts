import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixRockanyJournal() {
  console.log('🚀 Fixing Journal Entry for PO JSF/PO/26/012 (Rockany Industries LLC)...')

  // 1. Find Rockany Industries LLC supplier and AP account (21000006)
  const rockanySupplier = await prisma.supplier.findFirst({
    where: { name: { contains: 'Rockany' } }
  })
  const rockanyAccount = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: '21000006' }
  })

  if (!rockanySupplier || !rockanyAccount) {
    throw new Error('Rockany supplier or AP account (21000006) not found!')
  }

  // 2. Find Vendor Bill 3715 for Rockany
  const bill = await prisma.vendorBill.findUnique({
    where: { billNumber: '3715' },
    include: { journalEntry: { include: { lines: true } } }
  })

  if (!bill || !bill.journalEntry) {
    throw new Error('Vendor Bill 3715 or its Journal Entry not found!')
  }

  console.log(`  Found Journal Entry ${bill.journalEntry.id} (Ref: ${bill.journalEntry.reference})`)

  // Find credit line (credit: 3000.003 or matching bill amount)
  const creditLine = bill.journalEntry.lines.find(l => l.credit > 0)
  if (!creditLine) {
    throw new Error('Credit line not found on journal entry!')
  }

  // Update credit line to point to 21000006 Rockany Industries LLC and tag contactId
  await prisma.journalLine.update({
    where: { id: creditLine.id },
    data: {
      accountId: rockanyAccount.id,
      contactId: rockanySupplier.id,
      description: `AP — ${bill.billNumber} (${bill.vendorName})`
    }
  })

  console.log(`✅ Successfully updated Journal Line ${creditLine.id} to account ${rockanyAccount.accountNumber} (${rockanyAccount.name}) with contactId ${rockanySupplier.id}`)

  // 3. Audit all other Vendor Bills to ensure AP credit line matches the vendor's actual AP account
  console.log('\n--- Auditing all Vendor Bills & AP Journal Lines ---')
  const allBills = await prisma.vendorBill.findMany({
    include: {
      supplier: true,
      journalEntry: { include: { lines: { include: { account: true } } } }
    }
  })

  for (const b of allBills) {
    if (!b.journalEntry) continue
    const vendorName = b.vendorName || b.supplier?.name
    if (!vendorName) continue

    // Search matching AP account for vendor
    const matchingAp = await prisma.ledgerAccount.findFirst({
      where: {
        parentId: { not: null },
        type: 'LIABILITY',
        isActive: true,
        OR: [
          { name: { equals: vendorName, mode: 'insensitive' } },
          { name: { contains: vendorName, mode: 'insensitive' } }
        ]
      }
    })

    if (matchingAp) {
      const crLine = b.journalEntry.lines.find(l => l.credit > 0)
      if (crLine && crLine.accountId !== matchingAp.id) {
        console.log(`  Fixing Bill ${b.billNumber} (${vendorName}): Reassigning AP line from [${crLine.account?.accountNumber}] ${crLine.account?.name} to [${matchingAp.accountNumber}] ${matchingAp.name}`)
        await prisma.journalLine.update({
          where: { id: crLine.id },
          data: {
            accountId: matchingAp.id,
            contactId: b.supplierId || crLine.contactId || undefined,
            description: `AP — ${b.billNumber} (${vendorName})`
          }
        })
      }
    }
  }

  console.log('✅ Audit and correction complete!')
}

fixRockanyJournal().finally(() => prisma.$disconnect())
