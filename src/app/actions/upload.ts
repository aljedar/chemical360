"use server"

import { prisma } from "@/lib/prisma"

export async function uploadFile(formData: FormData) {
  const file = formData.get("file") as File
  if (!file) {
    throw new Error("No file provided")
  }

  // Convert File to Buffer for Prisma
  const arrayBuffer = await file.arrayBuffer()
  const buffer = Buffer.from(arrayBuffer)

  // Save to Database instead of cloud storage
  const savedFile = await prisma.fileStorage.create({
    data: {
      name: file.name,
      data: buffer,
      mimeType: file.type || "application/pdf"
    }
  })

  // Return the internal API URL
  return `/api/files/${savedFile.id}`
}
