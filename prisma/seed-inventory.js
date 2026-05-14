const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function main() {
  console.log('Seeding inventory data...')

  // 1. Create Items
  const items = [
    {
      itemCode: "MAT-SHT-S235JR-2",
      description: "[S235JR] - SHEET - 1500 x 3000 x 2 mm",
      unit: "PCS",
      family: "RAW MATERIAL",
      totalCost: 150,
      sellingPrice: 200
    },
    {
      itemCode: "MAT-RND-S355J2-40",
      description: "[S355J2] - ROUND BAR - 40 x 6000 mm",
      unit: "PCS",
      family: "RAW MATERIAL",
      totalCost: 120,
      sellingPrice: 180
    },
    {
      itemCode: "MAT-RND-S500MC-30",
      description: "[S500MC] - ROUND BAR - 30 x 6000 mm",
      unit: "PCS",
      family: "RAW MATERIAL",
      totalCost: 90,
      sellingPrice: 140
    },
    {
      itemCode: "MAT-FM-ER70S6-1.2-001",
      description: "[ER70S6] - MIG - SPOOL 15 KG - 1.2",
      unit: "KG",
      family: "CONSUMABLE",
      totalCost: 45,
      sellingPrice: 65
    },
    {
      itemCode: "CON-WLD-001",
      description: "Welding Helmet",
      unit: "PCS",
      family: "PPE",
      totalCost: 250,
      sellingPrice: 350
    }
  ]

  for (const item of items) {
    await prisma.itemMaster.upsert({
      where: { itemCode: item.itemCode },
      update: {},
      create: item
    })
  }

  const createdItems = await prisma.itemMaster.findMany()
  const item1 = createdItems.find(i => i.itemCode === "MAT-SHT-S235JR-2")
  const item2 = createdItems.find(i => i.itemCode === "MAT-RND-S355J2-40")
  const item3 = createdItems.find(i => i.itemCode === "MAT-RND-S500MC-30")
  const item4 = createdItems.find(i => i.itemCode === "MAT-FM-ER70S6-1.2-001")

  // 2. Create Batches & Movements
  
  // Item 1: 5 units in HZ01
  const batch1 = await prisma.stockBatch.create({
    data: {
      itemMasterId: item1.id,
      batchNumber: "HZ01",
      quantityReceived: 5,
      quantityRemaining: 5
    }
  })
  await prisma.stockMovement.create({
    data: {
      itemMasterId: item1.id,
      batchId: batch1.id,
      type: "GRN",
      quantity: 5,
      referenceId: "JSF/GRN/01",
      date: new Date(Date.now() - 86400000 * 2)
    }
  })

  // Item 2: 7 units in B7002
  const batch2 = await prisma.stockBatch.create({
    data: {
      itemMasterId: item2.id,
      batchNumber: "B7002",
      quantityReceived: 7,
      quantityRemaining: 7
    }
  })
  await prisma.stockMovement.create({
    data: {
      itemMasterId: item2.id,
      batchId: batch2.id,
      type: "GRN",
      quantity: 7,
      referenceId: "JSF/GRN/02",
      date: new Date(Date.now() - 86400000)
    }
  })

  // Item 3: -10 (Issue)
  // To have negative delta we need to issue. 
  // Let's create a batch first then issue more than it has (allowed if we don't check)
  const batch3 = await prisma.stockBatch.create({
    data: {
      itemMasterId: item3.id,
      batchNumber: "M9001",
      quantityReceived: 20,
      quantityRemaining: 10
    }
  })
  await prisma.stockMovement.create({
    data: {
      itemMasterId: item3.id,
      batchId: batch3.id,
      type: "MIN",
      quantity: 10,
      referenceId: "JSF/MIN/01",
      linkType: "JO",
      linkId: "JO/ALA/01"
    }
  })

  // Item 4: -72
  const batch4 = await prisma.stockBatch.create({
    data: {
      itemMasterId: item4.id,
      batchNumber: "CONS-01",
      quantityReceived: 100,
      quantityRemaining: 28
    }
  })
  await prisma.stockMovement.create({
    data: {
      itemMasterId: item4.id,
      batchId: batch4.id,
      type: "MIN",
      quantity: 72,
      referenceId: "JSF/MIN/02",
      linkType: "MRO"
    }
  })

  // 3. Create some Reports data
  const supplier = await prisma.supplier.create({
    data: {
      name: "AL AMIN METAL WORKS",
      email: "info@alamin.com",
      supplierCode: "SUP-001"
    }
  })

  const po = await prisma.purchaseOrder.create({
    data: {
      poNumber: "JSF/PO/001",
      supplierId: supplier.id,
      totalCost: 1500,
      type: "STOCK"
    }
  })

  await prisma.goodsReceiptNotice.create({
    data: {
      grnNumber: "JSF/GRN/01",
      poId: po.id,
      invoiceNumber: "INV-1001",
      receivedBy: "Admin"
    }
  })

  await prisma.materialIssueNotice.create({
    data: {
      minNumber: "JSF/MIN/01",
      linkType: "JO",
      linkId: "JO/ALA/01",
      requestedBy: "Production Manager",
      remarks: "Urgent release for machine 2"
    }
  })

  console.log('Seeding completed!')
}

main()
  .catch(e => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
