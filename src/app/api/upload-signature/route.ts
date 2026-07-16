import { NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    const data = await request.formData()
    const file: File | null = data.get('file') as unknown as File
    let userId: string | null = data.get('userId') as string

    if (!file || !userId) {
      return NextResponse.json({ success: false, error: 'File or userId missing' }, { status: 400 })
    }

    // Security: Only allow users to upload their own signature, or admin.
    // Ensure the userId is properly sanitized to prevent path traversal
    userId = userId.replace(/[^a-zA-Z0-9_-]/g, '')
    
    // Additional check: users can only upload for themselves unless they are ADMIN
    const user = session.user as any
    if (user?.id !== userId && user?.role !== "ADMIN") {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 403 })
    }

    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)

    const signaturesDir = join(process.cwd(), 'public', 'signatures')
    
    // Ensure directory exists
    if (!existsSync(signaturesDir)) {
      await mkdir(signaturesDir, { recursive: true })
    }

    // Save as [userId].png, assuming it's an image.
    // E.g. user_raphael.png
    const fileName = `${userId}.png`
    const path = join(signaturesDir, fileName)

    await writeFile(path, buffer)

    return NextResponse.json({ success: true, fileName })
  } catch (error: any) {
    console.error('Error uploading signature:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
