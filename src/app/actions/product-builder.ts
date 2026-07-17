"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { safeAction } from "@/lib/utils/error-handler"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getManufacturingSheets() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    return await prisma.manufacturingSheet.findMany({
      include: {
        itemMaster: true
      },
      orderBy: {
        dateAdded: 'desc'
      }
    })
  } catch (error) {
    console.error("Error fetching manufacturing sheets:", error)
    return []
  }
}

export async function getManufacturingSheet(id: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    return await prisma.manufacturingSheet.findUnique({
      where: { id },
      include: {
        itemMaster: true,
        subAssemblies: true,
        operations: true,
        outsourced: {
          include: {
            serviceItem: true
          }
        },
        boq: {
          include: {
            itemMaster: true
          }
        }
      }
    })
  } catch (error) {
    console.error(`Error fetching manufacturing sheet ${id}:`, error)
    return null
  }
}

export async function createManufacturingSheet(data: any) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  return await safeAction(async () => {
    const { subAssemblies, operations, outsourced, boq, ...header } = data
    
    // Verify uniqueness of sheetNumber
    let sheetNumber = header.sheetNumber || "MSHT-001"
    let existing = await prisma.manufacturingSheet.findUnique({ where: { sheetNumber } })
    let count = 1
    while (existing) {
      const parts = sheetNumber.split("-")
      const lastNum = parseInt(parts[1], 10) || 0
      sheetNumber = `MSHT-${(lastNum + count).toString().padStart(3, '0')}`
      existing = await prisma.manufacturingSheet.findUnique({ where: { sheetNumber } })
      count++
    }
    header.sheetNumber = sheetNumber

    // Mark previous version as obsolete if this is a new revision
    if (header.revision > 0) {
      await prisma.manufacturingSheet.updateMany({
        where: {
          itemMasterId: header.itemMasterId,
          status: "ACTIVE"
        },
        data: {
          status: "OBSOLETE"
        }
      })
    }

    const result = await prisma.manufacturingSheet.create({
      data: {
        ...header,
        subAssemblies: { create: subAssemblies },
        operations: { create: operations },
        outsourced: { create: outsourced },
        boq: { create: boq }
      }
    })

    // --- AUTOMATED COST SYNC ---
    // Calculate new total cost for the ItemMaster based on this sheet
    const STANDARD_HOURLY_RATE = 50

    // 1. Labor Cost (h * 50)
    const laborCost = operations.reduce((sum: number, op: any) => 
      sum + (Number(op.qtyPerUnit) || 0) * STANDARD_HOURLY_RATE, 0)

    // 2. Material Cost (from linked ItemMasters in BOQ)
    const boqItemIds = boq.map((b: any) => b.itemMasterId)
    const boqItemMasters = await prisma.itemMaster.findMany({
      where: { id: { in: boqItemIds } }
    })
    
    const materialCost = boq.reduce((sum: number, b: any) => {
      const item = boqItemMasters.find(im => im.id === b.itemMasterId)
      return sum + (Number(b.qty) || 0) * (item?.totalCost || 0)
    }, 0)

    // 3. Outsourced Cost
    const outsourcedIds = outsourced.map((o: any) => o.itemMasterId)
    const outsourcedMasters = await prisma.itemMaster.findMany({
      where: { id: { in: outsourcedIds } }
    })
    const outsourcedCost = outsourced.reduce((sum: number, o: any) => {
      const item = outsourcedMasters.find(im => im.id === o.itemMasterId)
      return sum + (item?.totalCost || 0)
    }, 0)

    const totalManufacturingCost = laborCost + materialCost + outsourcedCost

    // Update the ItemMaster
    await prisma.itemMaster.update({
      where: { id: header.itemMasterId },
      data: { 
        totalCost: totalManufacturingCost,
        // We can also set a default selling price (e.g. cost + 20%) if needed, 
        // but for now we'll just update the cost.
      }
    })

    revalidatePath("/dashboard/product-builder")
    revalidatePath("/dashboard/item-master")
    revalidatePath(`/dashboard/item-master/${header.itemMasterId}`)
    
    return result
  }, "Failed to save manufacturing sheet")
}

export async function getNextSheetNumber() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const lastSheet = await prisma.manufacturingSheet.findFirst({
    orderBy: { sheetNumber: 'desc' }
  })

  if (!lastSheet) return "MSHT-001"

  const lastNum = parseInt(lastSheet.sheetNumber.split('-')[1])
  return `MSHT-${(lastNum + 1).toString().padStart(3, '0')}`
}

export async function getProducts() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  return await prisma.itemMaster.findMany({
    where: {
      family: 'MAP'
    }
  })
}

export async function getServices() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
    return await prisma.itemMaster.findMany({
      where: {
        family: 'SRV'
      }
    })
}

export async function getBOQItems() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
    return await prisma.itemMaster.findMany({
      where: {
        family: {
            in: ['MAT', 'MAP', 'PSI']
        }
      }
    })
}
