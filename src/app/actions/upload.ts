"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function uploadFile(formData: FormData) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const file = formData.get("file") as File
  if (!file) {
    throw new Error("No file provided")
  }

  // Security: Prevent database DoS by enforcing a strict 2MB file size limit
  const MAX_SIZE_MB = 2;
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error(`File size exceeds the ${MAX_SIZE_MB}MB limit.`);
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
