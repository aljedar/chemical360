"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function registerMaterial(formData: FormData) {
  const name = formData.get("name") as string
  if (!name) return { success: false }

  try {
    // We'll create a dummy movement or just ensure it's in the registry
    // In this schema, materials seem to be derived from StockMovement
    // So "registering" a material might just mean creating a 0-quantity receipt or similar
    // Or if there's a Material model, we'd use that. 
    // Let's check the schema.
    await prisma.stockMovement.create({
      data: {
        material: name,
        quantity: 0,
        type: "RECEIPT",
        date: new Date(),
      }
    })
    revalidatePath("/dashboard/stock")
    return { success: true }
  } catch (error) {
    console.error(error)
    return { success: false }
  }
}

export async function addStock(formData: FormData) {
  const material = formData.get("material") as string
  const quantity = parseFloat(formData.get("quantity") as string)

  if (!material || isNaN(quantity)) return { success: false }

  try {
    await prisma.stockMovement.create({
      data: {
        material,
        quantity,
        type: "RECEIPT",
        date: new Date(),
      }
    })
    revalidatePath("/dashboard/stock")
    return { success: true }
  } catch (error) {
    console.error(error)
    return { success: false }
  }
}

export async function issueMaterial(formData: FormData) {
  const material = formData.get("material") as string
  const quantity = parseFloat(formData.get("quantity") as string)

  if (!material || isNaN(quantity)) return { success: false }

  try {
    await prisma.stockMovement.create({
      data: {
        material,
        quantity,
        type: "ISSUE",
        date: new Date(),
      }
    })
    revalidatePath("/dashboard/stock")
    return { success: true }
  } catch (error) {
    console.error(error)
    return { success: false }
  }
}
