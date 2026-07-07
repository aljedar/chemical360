import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function main() {
  // 1. Fix VAX International (Vendor) status: APPROVED → ACTIVE
  const vaxVendor = await prisma.supplier.findFirst({ where: { name: "VAX International (Vendor)" } })
  if (vaxVendor) {
    await prisma.supplier.update({ where: { id: vaxVendor.id }, data: { status: "ACTIVE" } })
    console.log("✔  VAX International (Vendor) → status: ACTIVE")
  } else {
    console.log("ℹ  VAX vendor not found")
  }

  // 2. Create Main Bank Account so PDC clearing has a real target account
  await prisma.ledgerAccount.upsert({
    where:  { accountNumber: "1100" },
    update: { name: "Main Bank Account", subType: "BANK", isActive: true },
    create: { accountNumber: "1100", name: "Main Bank Account", type: "ASSET", subType: "BANK", isActive: true }
  })
  console.log("✔  Main Bank Account (1100) ready — this is the PDC clearing target")

  // 3. Create Rockany Plus as a Client if it doesn't exist
  const rockany = await prisma.client.findFirst({ where: { name: { contains: "Rockany", mode: "insensitive" } } })
  if (!rockany) {
    await prisma.client.create({
      data: {
        name:       "Rockany Plus",
        email:      "info@rockanyplus.ae",
        phone:      "+971 4 000 0000",
        country:    "United Arab Emirates",
        clientCode: "ROC-001",
        address:    "Dubai, UAE",
        category:   "Corporate",
      }
    })
    console.log("✔  Created Client: Rockany Plus (ROC-001)")
  } else {
    console.log("ℹ  Rockany Plus already exists — ID:", rockany.id, "  name:", rockany.name)
  }

  // 4. Fix clientName on invoices that are null but have a relation chain
  const badInvoices = await prisma.invoice.findMany({
    where: { clientName: null },
    include: {
      jobOrder: {
        include: { quotation: { include: { enquiry: { include: { client: true } } } } }
      },
      quotation: {
        include: { enquiry: { include: { client: true } } }
      }
    }
  })
  let fixed = 0
  for (const inv of badInvoices) {
    const name =
      inv.jobOrder?.quotation?.enquiry?.client?.name ||
      inv.quotation?.enquiry?.client?.name
    if (name) {
      await prisma.invoice.update({ where: { id: inv.id }, data: { clientName: name } })
      fixed++
      console.log(`   → Fixed invoice ${inv.invoiceNumber} → clientName: ${name}`)
    }
  }
  console.log(`✔  Fixed clientName on ${fixed} invoice(s)`)

  // 5. Show current Client list (for confirmation)
  const allClients = await prisma.client.findMany({ select: { id: true, name: true, clientCode: true }, orderBy: { name: "asc" } })
  console.log(`\n📋  All Clients (${allClients.length} total):`)
  allClients.forEach(c => console.log(`   • ${c.name.padEnd(30)} ${c.clientCode ?? ""}`))

  // 6. Show current Supplier (ACTIVE) list
  const allSuppliers = await prisma.supplier.findMany({ where: { status: "ACTIVE" }, select: { id: true, name: true, supplierCode: true }, orderBy: { name: "asc" } })
  console.log(`\n🏭  Active Suppliers (${allSuppliers.length} total):`)
  allSuppliers.forEach(s => console.log(`   • ${s.name.padEnd(34)} ${s.supplierCode ?? ""}`))
}

main()
  .then(() => { console.log("\n✅  All DB fixes applied\n"); process.exit(0) })
  .catch(e => { console.error("❌", e.message); process.exit(1) })
  .finally(() => prisma.$disconnect())
