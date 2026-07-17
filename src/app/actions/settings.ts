"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revalidatePath } from "next/cache"
import { writeFile } from "fs/promises"
import { join } from "path"
import { mkdir } from "fs/promises"
import { existsSync } from "fs"

export async function getSystemSettings() {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")

  const settings = await prisma.systemSettings.findMany()
  return settings.reduce((acc, curr) => {
    acc[curr.key] = curr.value
    return acc
  }, {} as Record<string, string>)
}

export async function updateSystemSetting(key: string, value: string) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  await prisma.systemSettings.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  })

  revalidatePath("/dashboard/settings")
  return { success: true }
}

export async function uploadCompanyLogo(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  const file = formData.get("logo") as File
  if (!file) throw new Error("No file uploaded")

  const bytes = await file.arrayBuffer()
  const buffer = Buffer.from(bytes)

  const uploadDir = join(process.cwd(), "public", "uploads")
  if (!existsSync(uploadDir)) {
    await mkdir(uploadDir, { recursive: true })
  }

  const fileName = `logo-${Date.now()}.${file.name.split('.').pop()}`
  const filePath = join(uploadDir, fileName)

  await writeFile(filePath, buffer)
  
  const fileUrl = `/uploads/${fileName}`
  
  await prisma.systemSettings.upsert({
    where: { key: "company_logo_url" },
    update: { value: fileUrl },
    create: { key: "company_logo_url", value: fileUrl },
  })

  revalidatePath("/dashboard/settings")
  return { success: true, url: fileUrl }
}
