"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

function detectVerifiedMimeType(buffer: Buffer, claimedMime: string): string {
  if (buffer.length < 4) return claimedMime;
  const hex = buffer.subarray(0, 4).toString("hex").toUpperCase();

  if (hex === "89504E47") return "image/png";
  if (hex.startsWith("FFD8FF")) return "image/jpeg";
  if (hex === "25504446") return "application/pdf";
  if (hex === "52494646") return "image/webp";
  if (hex.startsWith("474946")) return "image/gif";

  return claimedMime;
}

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

  // Validate actual binary magic bytes
  const verifiedMimeType = detectVerifiedMimeType(buffer, file.type || "application/pdf");

  // Save to Database instead of cloud storage
  const savedFile = await prisma.fileStorage.create({
    data: {
      name: file.name,
      data: buffer,
      mimeType: verifiedMimeType
    }
  })

  // Return the internal API URL
  return `/api/files/${savedFile.id}`
}
