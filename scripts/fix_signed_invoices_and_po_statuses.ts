import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function fixSignedInvoicesAndPOStatuses() {
  console.log('🚀 Sweeping & Fixing Signed Invoices and PO Delivery Statuses...')

  // 1. Repair Signed Invoices Status
  const signedInvoices = await prisma.invoice.findMany({
    where: {
      OR: [
        { authorizedBySignature: { not: null } },
        { authorizedByName: { not: null } }
      ],
      status: { in: ['PENDING', 'DRAFT'] }
    }
  })

  console.log(`Found ${signedInvoices.length} signed invoices with PENDING/DRAFT status:`)
  for (const inv of signedInvoices) {
    await prisma.invoice.update({
      where: { id: inv.id },
      data: { status: 'ISSUED' }
    })
    console.log(`  ✅ REPAIRED Invoice #${inv.invoiceNumber}: Status updated from '${inv.status}' ──► 'ISSUED'`)
  }

  // 2. Repair Purchase Orders Delivery Statuses based on actual received items
  const pos = await prisma.purchaseOrder.findMany({
    include: { items: true }
  })

  console.log(`\nEvaluating delivery status for ${pos.length} total Purchase Orders:`)
  let repairedPOCount = 0

  for (const po of pos) {
    if (!po.items || po.items.length === 0) continue

    const isAllReceived = po.items.every(i => i.receivedQty >= i.qty)
    const isSomeReceived = po.items.some(i => i.receivedQty > 0)

    const expectedDeliveryStatus = isAllReceived ? 'DELIVERED' : (isSomeReceived ? 'PARTIAL_DELIVERY' : 'PENDING')

    if (po.deliveryStatus !== expectedDeliveryStatus) {
      repairedPOCount++
      await prisma.purchaseOrder.update({
        where: { id: po.id },
        data: { deliveryStatus: expectedDeliveryStatus as any }
      })
      console.log(`  ✅ REPAIRED PO #${po.poNumber}: deliveryStatus updated from '${po.deliveryStatus}' ──► '${expectedDeliveryStatus}'`)
    } else {
      console.log(`  OK PO #${po.poNumber}: deliveryStatus is already '${po.deliveryStatus}'`)
    }
  }

  console.log(`\n✓ Repaired ${signedInvoices.length} Invoices and ${repairedPOCount} Purchase Orders!`)
}

fixSignedInvoicesAndPOStatuses().finally(() => prisma.$disconnect())
