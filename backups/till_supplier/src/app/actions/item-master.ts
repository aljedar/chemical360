"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { generateItemCode, getNextSequentialNumber, ItemFamily } from "@/lib/services/item-id-service"
import { safeAction } from "@/lib/utils/error-handler"

interface ItemMasterInput {
  itemCode: string
  family?: ItemFamily
  category?: string
  type?: string
  unit?: string
  grade?: string
  thickness?: string
  standard?: string
  sequentialNumber?: number
  clientName?: string
  overhead?: number
  constructionCode?: string
  additionalInfo?: any
  description?: string
  drawingNo?: string
  revision?: number
  totalCost?: number
  sellingPrice?: number
  leadTime?: string
  boqItems: any[]
  operations: any[]
}

export async function createItemMaster(data: ItemMasterInput) {
  return await safeAction(async () => {
    const { boqItems, operations, ...header } = data
    
    // Recalculate sequential number on server to avoid race conditions
    let seqNum = data.sequentialNumber
    if (!seqNum) {
      let where: any = { family: data.family, category: data.category }
      if (data.family === 'MAT') {
        where = { ...where, type: data.type, grade: data.grade, thickness: data.thickness }
      } else if (['PSI', 'CON', 'SRV'].includes(data.family as string)) {
        where = { ...where, type: data.type }
      }
      seqNum = await getNextSequentialNumber(where)
    }

    const result = await prisma.itemMaster.create({
      data: {
        ...(header as any),
        sequentialNumber: seqNum,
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
  }, "Failed to create item master entry")
}

export async function updateItemMaster(id: string, data: ItemMasterInput) {
  return await safeAction(async () => {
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
  }, "Failed to update item master entry")
}

export async function deleteItemMaster(id: string) {
  return await safeAction(async () => {
    await prisma.itemMaster.delete({
      where: { id }
    })
    revalidatePath("/dashboard/item-master")
  }, "Failed to delete item master entry")
}

export async function getItemMaster(id: string) {
  try {
    return await prisma.itemMaster.findUnique({
      where: { id },
      include: {
        boqItems: true,
        operations: true
      }
    })
  } catch (error) {
    console.error(`Error fetching item master ${id}:`, error)
    return null
  }
}

/**
 * Live preview of the next code based on current form state
 */
export async function getPreviewCode(data: {
  family: ItemFamily
  category: string
  type?: string
  grade?: string
  thickness?: string
  drawingNo?: string
}) {
  try {
    return await generateItemCode(data)
  } catch (error) {
    console.error("Error generating preview code:", error)
    return "ERROR-GEN-CODE"
  }
}

export async function updateItemCost(id: string, totalCost: number) {
  return await safeAction(async () => {
    const result = await prisma.itemMaster.update({
      where: { id },
      data: { totalCost }
    })
    
    revalidatePath("/dashboard/item-master")
    revalidatePath(`/dashboard/item-master/${id}`)
    return result
  }, "Failed to update item cost")
}
