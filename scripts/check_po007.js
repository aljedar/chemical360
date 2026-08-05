const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function checkPO007() {
  console.log('--- Inspecting PO 007 and related Journal Entries ---')

  const pos = await prisma.purchaseOrder.findMany({
    where: { poNumber: { contains: '007' } },
    include: {
      items: { include: { itemMaster: true } },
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

  console.log('PO Count:', pos.length)
  for (const po of pos) {
    console.log(`PO ID: ${po.id}, PO Number: ${po.poNumber}, Total: ${po.totalAmount}`)
    console.log('Items:', po.items.map(i => ({ description: i.description, itemCode: i.itemMaster?.itemCode, itemName: i.itemMaster?.name, assetAccountId: i.itemMaster?.assetAccountId })))
    if (po.vendorBill) {
      console.log('Vendor Bill ID:', po.vendorBill.id, 'Bill Number:', po.vendorBill.billNumber)
      if (po.vendorBill.journalEntry) {
        console.log('Journal Entry ID:', po.vendorBill.journalEntry.id, 'Ref:', po.vendorBill.journalEntry.reference)
        console.log('Lines:', po.vendorBill.journalEntry.lines.map(l => ({
          accountNumber: l.account?.accountNumber,
          accountName: l.account?.name,
          debit: l.debit,
          credit: l.credit
        })))
      }
    }
  }

  // Also check any journal entries with reference JSF/PO/26/007 or related descriptions
  const jes = await prisma.journalEntry.findMany({
    where: {
      OR: [
        { reference: { contains: '007' } },
        { description: { contains: '007' } },
        { description: { contains: 'PO' } }
      ]
    },
    include: {
      lines: { include: { account: true } }
    }
  })

  console.log('\n--- Journal Entries matching "007" or "PO" ---')
  for (const je of jes) {
    if (je.reference?.includes('007') || je.description?.includes('007') || je.description?.includes('PO')) {
      console.log(`JE ID: ${je.id}, Ref: ${je.reference}, Status: ${je.status}, Desc: ${je.description}`)
      console.log('Lines:', je.lines.map(l => ({
        accountNumber: l.account?.accountNumber,
        accountName: l.account?.name,
        debit: l.debit,
        credit: l.credit
      })))
    }
  }
}

checkPO007().finally(() => prisma.$disconnect())
