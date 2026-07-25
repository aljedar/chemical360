"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { generateItemCode, getNextSequentialNumber, ItemFamily } from "@/lib/services/item-id-service"
import { safeAction } from "@/lib/utils/error-handler"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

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
  remarks?: string
  boqItems: any[]
  operations: any[]
}

const STANDARD_HOURLY_RATE = 50 // Standard rate in AED per hour

export async function createItemMaster(data: ItemMasterInput) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  return await safeAction(async () => {
    const { boqItems, operations, ...header } = data
    
    // Calculate Automated Cost if BOQ/Operations exist, otherwise retain user-entered header.totalCost
    const laborCost = (operations || []).reduce((sum, op) => sum + (Number(op.hours) || 0) * STANDARD_HOURLY_RATE, 0)
    const materialCost = (boqItems || []).reduce((sum, item) => sum + (Number(item.cost) || 0) * (Number(item.qty) || 1), 0)
    const calculatedCost = laborCost + materialCost
    const finalTotalCost = calculatedCost > 0 ? calculatedCost : (Number(header.totalCost) || 0)
    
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

    // Ensure itemCode is unique on server before creation
    let finalItemCode = header.itemCode
    if (header.family && header.category) {
      const existingCheck = await prisma.itemMaster.findUnique({
        where: { itemCode: finalItemCode }
      })
      if (existingCheck || !finalItemCode || finalItemCode === "PENDING-GENERATION") {
        finalItemCode = await generateItemCode({
          family: header.family as ItemFamily,
          category: header.category,
          type: header.type,
          grade: header.grade,
          thickness: header.thickness,
          drawingNo: header.drawingNo
        })
      }
    }

    const result = await prisma.itemMaster.create({
      data: {
        ...(header as any),
        itemCode: finalItemCode,
        totalCost: finalTotalCost,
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  return await safeAction(async () => {
    const { boqItems, operations, itemCode, sequentialNumber, ...header } = data
    
    // Calculate Automated Cost if BOQ/Operations exist, otherwise retain user-entered header.totalCost
    const laborCost = (operations || []).reduce((sum, op) => sum + (Number(op.hours) || 0) * STANDARD_HOURLY_RATE, 0)
    const materialCost = (boqItems || []).reduce((sum, item) => sum + (Number(item.cost) || 0) * (Number(item.qty) || 1), 0)
    const calculatedCost = laborCost + materialCost
    const finalTotalCost = calculatedCost > 0 ? calculatedCost : (Number(header.totalCost) || 0)
    
    // Cleanup old records to replace with new ones (simplified logic)
    await prisma.itemBOQ.deleteMany({ where: { itemId: id } })
    await prisma.itemOperation.deleteMany({ where: { itemId: id } })
    
    const result = await prisma.itemMaster.update({
      where: { id },
      data: {
        ...(header as any),
        totalCost: finalTotalCost,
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
    const session = await getServerSession(authOptions);
    if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized");
  return await safeAction(async () => {
    await prisma.itemMaster.update({
      where: { id },
      data: { isDeleted: true }
    })
    revalidatePath("/dashboard/item-master")
  }, "Failed to delete item master entry")
}

export async function getItemMaster(id: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    return await generateItemCode(data)
  } catch (error) {
    console.error("Error generating preview code:", error)
    return "ERROR-GEN-CODE"
  }
}

export async function updateItemCost(id: string, totalCost: number) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
