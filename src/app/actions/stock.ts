"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function registerMaterial(formData: FormData) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const name = formData.get("name") as string
  const itemMasterId = formData.get("itemMasterId") as string || "DUMMY_ID"
  if (!name) return { success: false }

  try {
    await prisma.stockMovement.create({
      data: {
        itemMasterId,
        material: name,
        quantity: 0,
        type: "GRN",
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const material = formData.get("material") as string
  const quantity = parseFloat(formData.get("quantity") as string)
  const itemMasterId = formData.get("itemMasterId") as string || "DUMMY_ID"

  if (!material || isNaN(quantity)) return { success: false }

  try {
    await prisma.stockMovement.create({
      data: {
        itemMasterId,
        material,
        quantity,
        type: "GRN",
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const material = formData.get("material") as string
  const quantity = parseFloat(formData.get("quantity") as string)
  const itemMasterId = formData.get("itemMasterId") as string || "DUMMY_ID"

  if (!material || isNaN(quantity)) return { success: false }

  try {
    await prisma.stockMovement.create({
      data: {
        itemMasterId,
        material,
        quantity,
        type: "MIN",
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
