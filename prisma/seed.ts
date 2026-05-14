import 'dotenv/config'
import { PrismaClient } from '@prisma/client'
const prisma = new PrismaClient()

async function main() {
  console.log("Seeding Manufacturing Database (Standard Mode with Local Import)...")

  // Clean the database
  try {
    await prisma.user.deleteMany()
    await prisma.invoice.deleteMany()
    await prisma.stockMovement.deleteMany()
    await prisma.purchaseOrder.deleteMany()
    await prisma.supplier.deleteMany()
    await prisma.bOQItem.deleteMany()
    await prisma.jobOrder.deleteMany()
    await prisma.quotationItem.deleteMany()
    await prisma.quotation.deleteMany()
    await prisma.enquiry.deleteMany()
    await prisma.client.deleteMany()
    await prisma.itemMaster.deleteMany()
  } catch (e) {
    console.log("Initial cleanup failed:", (e as Error).message)
  }
  
  // Create Mock Users
  await prisma.user.create({
    data: { 
      email: 'admin@jsfgroups.com', 
      name: 'JSF Admin', 
      role: 'ADMIN' 
    }
  })

  await prisma.user.create({
    data: { 
      email: 'dev@example.com', 
      name: 'Developer User', 
      role: 'ADMIN' 
    }
  })

  // Create 5 Clients
  const clientsData = [
    { name: 'Apex Manufacturing', email: 'alice@apex.com', phone: '555-0011' },
    { name: 'BuildWell Construction', email: 'bob@buildwell.com', phone: '555-0022' },
    { name: 'Core Logistics', email: 'charlie@corelog.com', phone: '555-0033' },
    { name: 'Delta Aerospace', email: 'diana@delta.com', phone: '555-0044' },
    { name: 'Eco Power Solutions', email: 'evan@ecopower.com', phone: '555-0055' },
  ]

  const clients = []
  for (const c of clientsData) {
    clients.push(await prisma.client.create({ data: c }))
  }

  // Create 5 Enquiries
  const enquiriesData = [
    { clientId: clients[0].id, enquiryNumber: 'ENQ-2026-001', description: 'Custom CNC Machined Parts (Batch of 500)', status: 'APPROVED' },
    { clientId: clients[1].id, enquiryNumber: 'ENQ-2026-002', description: 'Structural Steel Beams Procurement', status: 'NEW' },
    { clientId: clients[2].id, enquiryNumber: 'ENQ-2026-003', description: 'Automated Conveyor Belt System', status: 'UNDER_REVIEW' },
    { clientId: clients[3].id, enquiryNumber: 'ENQ-2026-004', description: 'Aerospace Grade Titanium Panels', status: 'REJECTED', reviewNotes: 'Cannot meet timeline.' },
    { clientId: clients[4].id, enquiryNumber: 'ENQ-2026-005', description: 'Solar Inverter Casings (Batch of 1000)', status: 'APPROVED' },
  ]

  const enquiries = []
  for (const e of enquiriesData) {
    enquiries.push(await prisma.enquiry.create({ data: e }))
  }

  // Create Quotations
  const q1 = await prisma.quotation.create({
    data: { enquiryId: enquiries[0].id, version: 1, status: 'SENT', sentAt: new Date() }
  })
  const q2 = await prisma.quotation.create({
    data: { enquiryId: enquiries[4].id, version: 1, status: 'APPROVED', sentAt: new Date() }
  })

  // Create Quotation Items
  await prisma.quotationItem.create({
    data: { quotationId: q1.id, itemCode: 'CNC-001', name: 'Machined Bracket', spec: 'Aluminum 6061', unitPrice: 25.50, qty: 500 }
  })
  await prisma.quotationItem.create({
    data: { quotationId: q2.id, itemCode: 'INV-CAS-001', name: 'Inverter Casing', spec: 'Stainless Steel', unitPrice: 15.00, qty: 1000 }
  })

  // Seed Job Order
  const jobOrder = await prisma.jobOrder.create({
    data: { quotationId: q2.id, status: 'IN_PROGRESS', assignedTo: 'Factory Floor 1', startDate: new Date() }
  })

  await prisma.bOQItem.create({
    data: { jobOrderId: jobOrder.id, material: 'Aluminum Billets', quantity: 200, unit: 'kg', inStock: false }
  })

  // Supplier
  const supplier = await prisma.supplier.create({
    data: { 
      name: 'MetalWorks Inc', 
      email: 'tom@metalworks.com', 
      phone: '+971500000000',
      supplierCode: 'META',
      status: 'ACTIVE',
      country: 'United Arab Emirates',
      category: 'Metal Supplier',
      class: 'A',
      leadTimeDays: 7 
    }
  })

  await prisma.purchaseOrder.create({
    data: { 
      poNumber: 'PO-2026-0001',
      supplierId: supplier.id, 
      jobOrderId: jobOrder.id, 
      controlStatus: 'APPROVED', 
      deliveryStatus: 'PENDING',
      totalCost: 1200.0,
      items: {
        create: [
          { description: 'Aluminum Billets', qty: 200, unit: 'kg', unitCost: 6.0, totalValue: 1200.0 }
        ]
      }
    }
  })

  // Seed a stock movement — requires itemMasterId (link to an ItemMaster)
  // We create the ItemMaster first, then reference it
  const stockItem = await prisma.itemMaster.create({
    data: {
      itemCode: 'MAT-AL-001',
      family: 'MAT',
      description: 'Aluminum Billets',
      unit: 'KG',
      category: 'RAW MATERIAL',
      totalCost: 6.0,
      sellingPrice: 10.0,
    }
  })

  await prisma.stockMovement.create({
    data: {
      itemMasterId: stockItem.id,
      material: 'Aluminum Billets',
      type: 'GRN',
      quantity: 200,
      referenceId: jobOrder.id,
    }
  })

  await prisma.invoice.create({
    data: { 
      invoiceNumber: "INV-2026-1001",
      jobOrderId: jobOrder.id, 
      amount: 12750.0, 
      vatAmount: 637.5, 
      status: 'DRAFT', 
      issuedAt: new Date() 
    }
  })

  // Seed Item Master
  console.log("Seeding Item Master...");
  
  // Products (MAP)
  await prisma.itemMaster.create({
    data: {
      itemCode: "ITM-001",
      family: "MAP",
      description: "Galvanized Steel Sheet 2mm",
      drawingNo: "DWG-S-101",
      totalCost: 45.0,
      sellingPrice: 85.0,
      leadTime: "3-5 Days",
      category: "SHEET METAL",
      boqItems: {
        create: [
          { materialDescription: "Raw Steel Plate", qty: 1.2, cost: 30.0 }
        ]
      },
      operations: {
        create: [
          { stepNo: 1, process: "Cutting", cost: 5.0 },
          { stepNo: 2, process: "Bending", cost: 10.0 }
        ]
      }
    }
  })

  await prisma.itemMaster.create({
    data: {
      itemCode: "ITM-002",
      family: "MAP",
      description: "Aluminum Extrusion Profile",
      drawingNo: "DWG-A-202",
      totalCost: 65.0,
      sellingPrice: 120.0,
      leadTime: "1 Week",
      category: "EXTRUSION",
      boqItems: {
        create: [
          { materialDescription: "Aluminum Ingot", qty: 2.5, cost: 50.0 }
        ]
      },
      operations: {
        create: [
          { stepNo: 1, process: "Extrusion", cost: 15.0 }
        ]
      }
    }
  })

  // Services (SRV)
  await prisma.itemMaster.create({
    data: {
      itemCode: "SRV-001",
      family: "SRV",
      description: "Powder Coating - Black",
      totalCost: 15.0,
      sellingPrice: 25.0,
      category: "FINISHING"
    }
  })

  await prisma.itemMaster.create({
    data: {
      itemCode: "SRV-002",
      family: "SRV",
      description: "Hot Dip Galvanizing",
      totalCost: 20.0,
      sellingPrice: 35.0,
      category: "FINISHING"
    }
  })

  // Materials (MAT)
  await prisma.itemMaster.create({
    data: {
      itemCode: "MAT-001",
      family: "MAT",
      description: "Steel Plate 2mm",
      totalCost: 10.0,
      sellingPrice: 15.0,
      category: "RAW MATERIAL"
    }
  })

  await prisma.itemMaster.create({
    data: {
      itemCode: "MAT-002",
      family: "MAT",
      description: "M8 Stainless Bolt",
      totalCost: 0.5,
      sellingPrice: 1.2,
      category: "HARDWARE"
    }
  })

  // Purchased Items (PSI)
  await prisma.itemMaster.create({
    data: {
      itemCode: "PSI-001",
      family: "PSI",
      description: "Electric Motor 1HP",
      totalCost: 150.0,
      sellingPrice: 220.0,
      category: "COMPONENTS"
    }
  })

  console.log('Manufacturing Seed completed successfully.')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async (e) => {
    console.error(JSON.stringify(e, null, 2))
    await prisma.$disconnect()
    process.exit(1)
  })
