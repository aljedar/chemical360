import { prisma } from "../src/lib/prisma"

async function checkPO009() {
  const pos = await prisma.$queryRaw`SELECT * FROM "PurchaseOrder" WHERE "poNumber" LIKE '%009%'` as any[]
  console.log("PO 009:", pos)

  if (pos.length > 0) {
    const items = await prisma.$queryRaw`SELECT * FROM "PurchaseOrderItem" WHERE "poId" = ${pos[0].id}` as any[]
    console.log("PO 009 Items:", items)
  }
}

checkPO009().catch(console.error).finally(() => prisma.$disconnect())
