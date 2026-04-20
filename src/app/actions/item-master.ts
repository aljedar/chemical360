"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

interface ItemMasterInput {
  itemCode: string
  description?: string
  drawingNo?: string
  revision?: number
  materialSpec?: string
  totalCost?: number
  sellingPrice?: number
  boqItems: any[]
  operations: any[]
}

export async function createItemMaster(data: ItemMasterInput) {
  const { boqItems, operations, ...header } = data
  
  const result = await prisma.itemMaster.create({
    data: {
      ...(header as any),
      boqItems: {
        create: boqItems
      },
      operations: {
        create: operations
      }
    }
  })
  
  revalidatePath("/dashboard/item-master")
  return result
}

export async function updateItemMaster(id: string, data: ItemMasterInput) {
  const { boqItems, operations, ...header } = data
  
  // Cleanup old records to replace with new ones (simplified logic)
  await prisma.itemBOQ.deleteMany({ where: { itemId: id } })
  await prisma.itemOperation.deleteMany({ where: { itemId: id } })
  
  const result = await prisma.itemMaster.update({
    where: { id },
    data: {
      ...(header as any),
      boqItems: {
        create: boqItems
      },
      operations: {
        create: operations
      }
    }
  })
  
  revalidatePath("/dashboard/item-master")
  revalidatePath(`/dashboard/item-master/${id}`)
  return result
}

export async function deleteItemMaster(id: string) {
  await prisma.itemMaster.delete({
    where: { id }
  })
  revalidatePath("/dashboard/item-master")
}

export async function getItemMaster(id: string) {
  return await prisma.itemMaster.findUnique({
    where: { id },
    include: {
      boqItems: true,
      operations: true
    }
  })
}
export async function getNextItemCode() {
  const lastItem = await prisma.itemMaster.findFirst({
    where: {
      itemCode: {
        startsWith: "ITC"
      }
    },
    orderBy: {
      itemCode: 'desc'
    }
  })

  if (!lastItem) return "ITC001"

  const lastCode = lastItem.itemCode
  const matches = lastCode.match(/ITC(\d+)/)
  if (!matches) return "ITC001"

  const nextNum = parseInt(matches[1]) + 1
  return `ITC${nextNum.toString().padStart(3, '0')}`
}
export async function updateItemCost(id: string, totalCost: number) {
  const result = await prisma.itemMaster.update({
    where: { id },
    data: { totalCost }
  })
  
  revalidatePath("/dashboard/item-master")
  revalidatePath(`/dashboard/item-master/${id}`)
  return result
}
