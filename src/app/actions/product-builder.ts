"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { safeAction } from "@/lib/utils/error-handler"

export async function getManufacturingSheets() {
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
  return await safeAction(async () => {
    const { subAssemblies, operations, outsourced, boq, ...header } = data
    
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

    revalidatePath("/dashboard/product-builder")
    return result
  }, "Failed to save manufacturing sheet")
}

export async function getNextSheetNumber() {
  const lastSheet = await prisma.manufacturingSheet.findFirst({
    orderBy: { sheetNumber: 'desc' }
  })

  if (!lastSheet) return "MSHT-001"

  const lastNum = parseInt(lastSheet.sheetNumber.split('-')[1])
  return `MSHT-${(lastNum + 1).toString().padStart(3, '0')}`
}

export async function getProducts() {
  return await prisma.itemMaster.findMany({
    where: {
      family: 'MAP'
    }
  })
}

export async function getServices() {
    return await prisma.itemMaster.findMany({
      where: {
        family: 'SRV'
      }
    })
}

export async function getBOQItems() {
    return await prisma.itemMaster.findMany({
      where: {
        family: {
            in: ['MAT', 'MAP', 'PSI']
        }
      }
    })
}
