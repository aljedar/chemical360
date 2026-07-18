import { prisma } from "@/lib/prisma"
import { ItemMasterRegistry } from "@/components/item-master/item-master-registry"

export default async function ItemMasterRegistryPage() {
  const items = await prisma.itemMaster.findMany({
    where: { isDeleted: false },
    orderBy: { createdAt: 'desc' },
  })

  // Convert Date objects to strings for Client Component serialization if needed, 
  // though Next.js usually handles top-level shallow Date objects.
  
  return (
    <ItemMasterRegistry initialItems={items} />
  )
}
