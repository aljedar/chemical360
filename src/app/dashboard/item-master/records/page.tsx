import { prisma } from "@/lib/prisma"
import { ItemsRecordClient, ItemRecordRow } from "@/components/item-master/items-record-client"

export const dynamic = "force-dynamic"

export default async function ItemsRecordPage() {
  const items = await prisma.itemMaster.findMany({
    orderBy: [{ isDeleted: "asc" }, { createdAt: "desc" }],
    include: {
      stockBatches: {
        select: { quantityRemaining: true },
      },
      _count: {
        select: {
          purchaseOrderItems: true,
          stockMovements: true,
        },
      },
    },
  })

  const records: ItemRecordRow[] = items.map((item) => ({
    id: item.id,
    itemCode: item.itemCode,
    family: item.family,
    category: item.category,
    type: item.type,
    unit: item.unit,
    grade: item.grade,
    thickness: item.thickness,
    drawingNo: item.drawingNo,
    revision: item.revision,
    description: item.description,
    totalCost: Number(item.totalCost) || 0,
    sellingPrice: Number(item.sellingPrice) || 0,
    isNonSellable: Boolean(item.isNonSellable),
    isDeleted: Boolean(item.isDeleted),
    stockOnHand: item.stockBatches.reduce((sum, b) => sum + (Number(b.quantityRemaining) || 0), 0),
    poCount: item._count.purchaseOrderItems,
    movementCount: item._count.stockMovements,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }))

  return <ItemsRecordClient items={records} />
}
