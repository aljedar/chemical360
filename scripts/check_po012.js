const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkPO012() {
  console.log('--- Inspecting PO 012 and Rockany Industries POs ---')

  const pos = await prisma.purchaseOrder.findMany({
    where: {
      OR: [
        { poNumber: { contains: '012' } },
        { poNumber: { contains: '010' } },
        { supplier: { name: { contains: 'Rockany' } } }
      ]
    },
    include: {
      supplier: true,
      vendorBill: {
        include: {
          journalEntry: {
            include: {
              lines: { include: { account: true } }
            }
          }
        }
      }
    }
  })

  console.log(`Found ${pos.length} Purchase Orders matching Rockany / 012 / 010:`)
  for (const po of pos) {
    console.log(`\nPO ID: ${po.id}`)
    console.log(`  PO Number: ${po.poNumber}`)
    console.log(`  Supplier: ${po.supplier?.name} (ID: ${po.supplierId})`)
    console.log(`  Control Status: ${po.controlStatus}`)
    console.log(`  Total Amount: ${po.totalAmount}`)
    console.log(`  Vendor Bill ID: ${po.vendorBillId}`)

    if (po.vendorBill) {
      const vb = po.vendorBill
      console.log(`  Vendor Bill: ID=${vb.id}, BillNumber=${vb.billNumber}, VendorName=${vb.vendorName}, Amount=${vb.amount}, Status=${vb.status}`)
      if (vb.journalEntry) {
        const je = vb.journalEntry
        console.log(`  Journal Entry: ID=${je.id}, Ref=${je.reference}, Status=${je.status}, SourceType=${je.sourceType}`)
        console.log('  Journal Lines:')
        for (const line of je.lines) {
          console.log(`    - Account [${line.account?.accountNumber}] ${line.account?.name}: DR ${line.debit} / CR ${line.credit}`)
        }
      } else {
        console.log('  ⚠️ Vendor Bill HAS NO linked Journal Entry!')
      }
    } else {
      console.log('  ⚠️ Purchase Order HAS NO linked Vendor Bill!')
    }
  }

  // Also check all Vendor Bills with Rockany
  const vbs = await prisma.vendorBill.findMany({
    where: {
      OR: [
        { vendorName: { contains: 'Rockany' } },
        { supplier: { name: { contains: 'Rockany' } } }
      ]
    },
    include: {
      journalEntry: { include: { lines: { include: { account: true } } } }
    }
  })

  console.log(`\nFound ${vbs.length} Vendor Bills for Rockany:`)
  for (const vb of vbs) {
    console.log(`Vendor Bill: ID=${vb.id}, BillNumber=${vb.billNumber}, VendorName=${vb.vendorName}, Amount=${vb.amount}`)
    if (vb.journalEntry) {
      console.log(`  Journal Entry: ID=${vb.journalEntry.id}, Ref=${vb.journalEntry.reference}, Lines count=${vb.journalEntry.lines.length}`)
      for (const line of vb.journalEntry.lines) {
        console.log(`    - Account [${line.account?.accountNumber}] ${line.account?.name}: DR ${line.debit} / CR ${line.credit}`)
      }
    } else {
      console.log('  ⚠️ NO Journal Entry!')
    }
  }
}

checkPO012().finally(() => prisma.$disconnect())
