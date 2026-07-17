"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export async function updateSequenceConfig(id: string, data: { prefix?: string; includeYear?: boolean; yearFormat?: string | null; padLength?: number; resetPeriod?: string; currentValue?: number }) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  await prisma.sequenceConfig.update({
    where: { id },
    data
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function createApprovalRule(data: { entityType: string; amountThreshold: number; requiredRole: string }) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  await prisma.approvalRule.create({
    data
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function deleteApprovalRule(id: string) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  await prisma.approvalRule.delete({
    where: { id }
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}
