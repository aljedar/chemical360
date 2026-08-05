const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function auditSignedInvoicesAndPOs() {
  console.log('--- Deep Auditing Signed Invoices and PO Delivery Statuses ---')

  // 1. Audit Invoices
  const invoices = await prisma.invoice.findMany({
    include: { jobOrder: true }
  })
  console.log(`Auditing ${invoices.length} total Invoices:`)
  let mislabeledInvoices = 0
  for (const inv of invoices) {
    const hasSig = !!inv.authorizedBySignature || !!inv.authorizedByName
    console.log(`Invoice #${inv.invoiceNumber} | status=${inv.status} | hasSig=${hasSig} | amount=${inv.amount} | amountPaid=${inv.amountPaid}`)
    if (hasSig && inv.status === 'PENDING') {
      mislabeledInvoices++
      console.log(`  ❌ MISLABELED INVOICE: #${inv.invoiceNumber} has signature but status is 'PENDING'!`)
    }
  }

  // 2. Audit Purchase Orders
  const pos = await prisma.purchaseOrder.findMany({
    include: {
      items: true,
      receipts: true
    }
  })
  console.log(`\nAuditing ${pos.length} total Purchase Orders:`)
  for (const po of pos) {
    let totalQty = 0
    let totalReceived = 0
    for (const item of po.items) {
      totalQty += item.qty
      totalReceived += item.receivedQty || 0
    }
    console.log(`PO #${po.poNumber} | controlStatus=${po.controlStatus} | deliveryStatus=${po.deliveryStatus} | totalQty=${totalQty} | totalReceived=${totalReceived} | receiptsCount=${po.receipts.length}`)
  }

  console.log(`\nMislabeled Invoices found: ${mislabeledInvoices}`)
}

auditSignedInvoicesAndPOs().finally(() => prisma.$disconnect())
