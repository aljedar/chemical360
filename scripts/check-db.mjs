import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()
async function main() {
  const clients  = await prisma.client.findMany({ select: { id: true, name: true, clientCode: true }, orderBy: { name: "asc" } })
  const invoices = await prisma.invoice.count()
  const suppliers = await prisma.supplier.findMany({ select: { id: true, name: true, status: true }, orderBy: { name: "asc" } })
  const bankAccs = await prisma.ledgerAccount.findMany({ where: { subType: "BANK" }, select: { accountNumber: true, name: true, isActive: true } })
  console.log(`\nClients (${clients.length}):`)
  clients.forEach(c => console.log(`  • ${c.name.padEnd(32)} ${c.clientCode ?? ""}`))
  console.log(`\nInvoices total: ${invoices}`)
  console.log(`\nSuppliers (${suppliers.length}):`)
  suppliers.forEach(s => console.log(`  • [${s.status.padEnd(12)}] ${s.name}`))
  console.log(`\nBANK accounts:`)
  bankAccs.forEach(a => console.log(`  • ${a.accountNumber}  ${a.name}  active=${a.isActive}`))
}
main().then(() => process.exit(0)).catch(e => { console.error(e.message); process.exit(1) }).finally(() => prisma.$disconnect())
