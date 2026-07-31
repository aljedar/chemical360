"use server"

import { logActivity } from "@/lib/services/audit-service"

import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { getNextSequenceValue } from "@/lib/sequences"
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
    
    header.sheetNumber = await getNextSequenceValue("MASTER_SHEET")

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
      where: { 
        isDeleted: false,
        id: { in: boqItemIds } 
      }
    })
    
    const materialCost = boq.reduce((sum: number, b: any) => {
      const item = boqItemMasters.find(im => im.id === b.itemMasterId)
      return sum + (Number(b.qty) || 0) * (item?.totalCost || 0)
    }, 0)

    // 3. Outsourced Cost
    const outsourcedIds = outsourced.map((o: any) => o.itemMasterId)
    const outsourcedMasters = await prisma.itemMaster.findMany({ 
      where: { 
        isDeleted: false,
        id: { in: outsourcedIds } 
      }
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

    // Audit logging
    await logActivity({
      entityId: result.id,
      entityType: "MANUFACTURING_SHEET",
      action: "CREATED",
      comments: `Created Manufacturing Sheet #${result.sheetNumber} (Rev ${result.revision})`,
      userId: (session.user as any)?.id,
      userName: session.user?.name || session.user?.email || "System User"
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
      isDeleted: false,
      family: 'MAP'
    }
  })
}

export async function getServices() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
    return await prisma.itemMaster.findMany({ 
      where: {
        isDeleted: false,
        family: 'SRV'
      }
    })
}

export async function getBOQItems() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
    return await prisma.itemMaster.findMany({ 
      where: {
        isDeleted: false,
        family: {
            in: ['MAT', 'MAP', 'PSI']
        }
      }
    })
}

export async function deleteManufacturingSheet(id: string) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const result = await prisma.manufacturingSheet.delete({
      where: { id }
    })

    revalidatePath("/dashboard/product-builder")
    return result
  }, "Failed to delete manufacturing sheet")
}



export async function updateManufacturingSheet(id: string, data: any) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const existing = await prisma.manufacturingSheet.findUnique({
      where: { id },
      include: { subAssemblies: true, operations: true, outsourced: true, boq: true }
    })
    if (!existing) throw new Error("Manufacturing Sheet not found");

    const { subAssemblies, operations, outsourced, boq, ...header } = data

    // Delete existing relation children
    await prisma.$transaction([
      prisma.manufacturingSheetSubAssembly.deleteMany({ where: { sheetId: id } }),
      prisma.manufacturingSheetOperation.deleteMany({ where: { sheetId: id } }),
      prisma.manufacturingSheetOutsourced.deleteMany({ where: { sheetId: id } }),
      prisma.manufacturingSheetBOQ.deleteMany({ where: { sheetId: id } }),
    ])

    // Update manufacturing sheet header & create new children
    const result = await prisma.manufacturingSheet.update({
      where: { id },
      data: {
        revision: header.revision !== undefined ? header.revision : existing.revision,
        itemMasterId: header.itemMasterId || existing.itemMasterId,
        isBoughtProduct: header.isBoughtProduct !== undefined ? header.isBoughtProduct : existing.isBoughtProduct,
        reasonForUpdate: header.reasonForUpdate || null,
        subAssemblies: { create: subAssemblies || [] },
        operations: { create: operations || [] },
        outsourced: { create: outsourced || [] },
        boq: { create: boq || [] }
      }
    })

    // Audit Logging
    await logActivity({
      entityId: id,
      entityType: "MANUFACTURING_SHEET",
      action: "UPDATED",
      comments: `Updated Manufacturing Sheet #${existing.sheetNumber} (Rev ${result.revision})`,
      userId: (session.user as any)?.id,
      userName: session.user?.name || session.user?.email || "System User"
    })

    // Cost calculation sync
    const STANDARD_HOURLY_RATE = 50
    const laborCost = (operations || []).reduce((sum: number, op: any) => 
      sum + (Number(op.qtyPerUnit) || 0) * STANDARD_HOURLY_RATE, 0)

    const boqItemIds = (boq || []).map((b: any) => b.itemMasterId).filter(Boolean)
    const boqItemMasters = await prisma.itemMaster.findMany({ 
      where: { isDeleted: false, id: { in: boqItemIds } }
    })
    const materialCost = (boq || []).reduce((sum: number, b: any) => {
      const item = boqItemMasters.find(im => im.id === b.itemMasterId)
      return sum + (Number(b.qty) || 0) * (item?.totalCost || 0)
    }, 0)

    const outsourcedIds = (outsourced || []).map((o: any) => o.itemMasterId).filter(Boolean)
    const outsourcedMasters = await prisma.itemMaster.findMany({ 
      where: { isDeleted: false, id: { in: outsourcedIds } }
    })
    const outsourcedCost = (outsourced || []).reduce((sum: number, o: any) => {
      const item = outsourcedMasters.find(im => im.id === o.itemMasterId)
      return sum + (item?.totalCost || 0)
    }, 0)

    const totalManufacturingCost = laborCost + materialCost + outsourcedCost
    await prisma.itemMaster.update({
      where: { id: header.itemMasterId || existing.itemMasterId },
      data: { totalCost: totalManufacturingCost }
    })

    revalidatePath("/dashboard/product-builder")
    revalidatePath("/dashboard/item-master")
    revalidatePath(`/dashboard/item-master/${header.itemMasterId || existing.itemMasterId}`)

    return result
  }, "Failed to update manufacturing sheet")
}
