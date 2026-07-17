"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import bcrypt from "bcryptjs"

export async function createUser(data: { name: string; email: string; role: string; rawPassword?: string }) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  const existing = await prisma.user.findUnique({ where: { email: data.email } })
  if (existing) throw new Error("Email already in use")

  const hashedPassword = await bcrypt.hash(data.rawPassword || "jsf2026", 10)

  await prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      role: data.role,
      hashedPassword,
    }
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function resetUserPassword(userId: string, newRawPassword?: string) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  const hashedPassword = await bcrypt.hash(newRawPassword || "jsf2026", 10)

  await prisma.user.update({
    where: { id: userId },
    data: { hashedPassword }
  })

  return { success: true }
}

export async function updateUserRole(userId: string, newRole: string) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  await prisma.user.update({
    where: { id: userId },
    data: { role: newRole }
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function deleteUser(userId: string) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  if ((session.user as any).id === userId) throw new Error("Cannot delete your own account")

  await prisma.user.delete({
    where: { id: userId }
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}
