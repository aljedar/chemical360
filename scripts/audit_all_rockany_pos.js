const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function auditRockanyPOs() {
  console.log('--- Deep Auditing All POs and Vendor Bills for Rockany Industries LLC ---')

  const pos = await prisma.purchaseOrder.findMany({
    where: {
      OR: [
        { supplier: { name: { contains: 'Rockany' } } },
        { poNumber: { contains: '010' } },
        { poNumber: { contains: '012' } }
      ]
    },
    include: {
      supplier: true,
      items: true,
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

  console.log(`Found ${pos.length} Purchase Orders:`)
  for (const po of pos) {
    console.log(`\n========================================`)
    console.log(`PO Number: ${po.poNumber} (ID: ${po.id})`)
    console.log(`Supplier: ${po.supplier?.name} (ID: ${po.supplierId})`)
    console.log(`Control Status: ${po.controlStatus}`)
    console.log(`Total Cost: ${po.totalCost}`)
    console.log(`Vendor Bill ID: ${po.vendorBillId}`)
    console.log(`PO Items (${po.items.length}):`)
    for (const item of po.items) {
      console.log(`  - [Item ${item.id}] ${item.description}: Qty ${item.qty} @ ${item.unitCost} = ${item.totalValue}`)
    }

    if (po.vendorBill) {
      const vb = po.vendorBill
      console.log(`Vendor Bill: ID=${vb.id}, BillNumber=${vb.billNumber}, AccountId=${vb.accountId}, VendorName=${vb.vendorName}, Amount=${vb.amount}, Status=${vb.status}`)
      if (vb.journalEntry) {
        const je = vb.journalEntry
        console.log(`  Journal Entry: ID=${je.id}, Ref=${je.reference}, Status=${je.status}`)
        console.log(`  Journal Lines (${je.lines.length}):`)
        for (const l of je.lines) {
          console.log(`    - Line [${l.id}] Account [${l.account?.accountNumber}] ${l.account?.name}: DR ${l.debit} / CR ${l.credit} | contactId=${l.contactId} | billId=${l.billId}`)
        }
      } else {
        console.log(`  ⚠️ Vendor Bill ${vb.billNumber} HAS NO Journal Entry!`)
      }
    } else {
      console.log(`  ⚠️ PO ${po.poNumber} has NO linked Vendor Bill!`)
    }
  }

  // Also check ALL Vendor Bills in the system to see if any other Rockany bill exists
  const allRockanyBills = await prisma.vendorBill.findMany({
    where: {
      OR: [
        { vendorName: { contains: 'Rockany' } },
        { supplierId: { in: pos.map(p => p.supplierId) } }
      ]
    },
    include: {
      journalEntry: { include: { lines: { include: { account: true } } } }
    }
  })

  console.log(`\n========================================`)
  console.log(`All Vendor Bills linked to Rockany (${allRockanyBills.length}):`)
  for (const vb of allRockanyBills) {
    console.log(`Vendor Bill ID=${vb.id}, BillNumber=${vb.billNumber}, SupplierId=${vb.supplierId}, AccountId=${vb.accountId}, Amount=${vb.amount}`)
    if (vb.journalEntry) {
      for (const l of vb.journalEntry.lines) {
        console.log(`  - Account [${l.account?.accountNumber}] ${l.account?.name}: DR ${l.debit} / CR ${l.credit} | contactId=${l.contactId}`)
      }
    } else {
      console.log(`  ⚠️ Vendor Bill ${vb.billNumber} has NO journal entry!`)
    }
  }
}

auditRockanyPOs().finally(() => prisma.$disconnect())
