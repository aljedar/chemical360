const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function auditVatReturnPOs() {
  console.log('--- Deep Auditing All Purchase Orders for VAT Return Inclusion ---')

  const pos = await prisma.purchaseOrder.findMany({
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
    },
    orderBy: { createdAt: 'desc' }
  })

  console.log(`Found ${pos.length} total Purchase Orders:`)

  let inVatCount = 0
  let missingVatCount = 0

  for (const po of pos) {
    const isBilled = po.controlStatus === 'BILLED' && po.vendorBill
    const vb = po.vendorBill
    const je = vb?.journalEntry
    const vatLine = je?.lines.find(l => l.account?.accountNumber === '29090005' || l.account?.name.includes('VAT'))

    if (isBilled && je && je.status === 'POSTED' && vatLine) {
      inVatCount++
      console.log(`✅ IN VAT RETURN [PO ${po.poNumber}]: Supplier="${po.supplier?.name}" | Control="${po.controlStatus}" | Delivery="${po.deliveryStatus}" | Total=AED ${po.totalCost} | VAT Amount=AED ${vatLine.debit}`)
    } else if (isBilled) {
      missingVatCount++
      console.log(`❌ NOT IN VAT RETURN [PO ${po.poNumber}]: Control="${po.controlStatus}" | VendorBillId=${po.vendorBillId} | JournalPosted=${je?.status} | HasVATLine=${!!vatLine}`)
    } else {
      console.log(`ℹ️ UNBILLED [PO ${po.poNumber}]: Control="${po.controlStatus}" (Not in VAT Return)`)
    }
  }

  console.log(`\n========================================`)
  console.log(`TOTAL POs BILLED: ${inVatCount + missingVatCount}`)
  console.log(`OFFICIALLY INCLUDED IN VAT RETURN: ${inVatCount}`)
  console.log(`MISSING FROM VAT RETURN: ${missingVatCount}`)
}

auditVatReturnPOs().finally(() => prisma.$disconnect())
