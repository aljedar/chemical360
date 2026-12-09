import { NextResponse } from 'next/server'
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from '@/lib/prisma'
import fs from 'node:fs/promises'
import path from 'node:path'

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

    // Validation: Check file type
    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, error: 'Invalid file type. Only images are allowed.' }, { status: 400 })
    }

    // Validation: Check file size (<= 1MB)
    const MAX_SIZE_MB = 1
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      return NextResponse.json({ success: false, error: `File size exceeds ${MAX_SIZE_MB}MB limit.` }, { status: 400 })
    }

    // Save locally to public/signatures/ (replaces Vercel Blob for local server hosting)
    const safeOriginalName = path.basename(file.name).replace(/[^a-zA-Z0-9_.-]/g, '_')
    const fileName = `${userId}-${Date.now()}-${safeOriginalName}`
    const signaturesDir = path.join(process.cwd(), 'public', 'signatures')
    await fs.mkdir(signaturesDir, { recursive: true })

    const buffer = Buffer.from(await file.arrayBuffer())
    await fs.writeFile(path.join(signaturesDir, fileName), buffer)

    const publicUrl = `/signatures/${fileName}`

    // Save the local signature URL to the database
    await prisma.user.update({
      where: { id: userId },
      data: { signatureUrl: publicUrl }
    })

    return NextResponse.json({ success: true, fileName: publicUrl, url: publicUrl })
  } catch (error: any) {
    console.error('Error uploading signature:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
