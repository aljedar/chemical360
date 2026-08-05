const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function auditAllVendorBills() {
  console.log('--- Deep Auditing ALL Vendor Bills and Journal Lines in System ---')

  const bills = await prisma.vendorBill.findMany({
    include: {
      supplier: true,
      journalEntry: {
        include: {
          lines: { include: { account: true } }
        }
      }
    }
  })

  console.log(`Auditing ${bills.length} total Vendor Bills in database:`)

  let misattributedCount = 0

  for (const b of bills) {
    const vendorName = b.vendorName || b.supplier?.name || 'UNKNOWN'
    if (!b.journalEntry) {
      console.log(`⚠️ Vendor Bill ${b.billNumber} (${vendorName}) HAS NO journal entry!`)
      continue
    }

    const crLine = b.journalEntry.lines.find(l => l.credit > 0)
    if (!crLine) {
      console.log(`⚠️ Vendor Bill ${b.billNumber} (${vendorName}) HAS NO credit line!`)
      continue
    }

    const accountName = crLine.account?.name || 'UNKNOWN'
    const isMatching = accountName.toLowerCase().includes(vendorName.toLowerCase()) || vendorName.toLowerCase().includes(accountName.toLowerCase())

    if (!isMatching) {
      misattributedCount++
      console.log(`❌ MISATTRIBUTION DETECTED [Bill #${b.billNumber}]: Vendor Name="${vendorName}" | Posted AP Account=[${crLine.account?.accountNumber}] ${accountName} | Credit Amount=${crLine.credit}`)
    } else {
      console.log(`✅ OK [Bill #${b.billNumber}]: Vendor Name="${vendorName}" | Posted AP Account=[${crLine.account?.accountNumber}] ${accountName} | Credit Amount=${crLine.credit}`)
    }
  }

  console.log(`\nTotal Misattributed Vendor Bills found: ${misattributedCount}`)
}

auditAllVendorBills().finally(() => prisma.$disconnect())
