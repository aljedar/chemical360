"use server"

import { put } from "@vercel/blob"
import { revalidatePath } from "next/cache"

export async function uploadFile(formData: FormData) {
  const file = formData.get("file") as File
  if (!file) {
    throw new Error("No file provided")
  }

  // Upload to Vercel Blob
  // Note: Requires BLOB_READ_WRITE_TOKEN in environment variables
  const blob = await put(file.name, file, {
    access: "public",
  })

  return blob.url
}
