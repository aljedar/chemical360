import { NextResponse } from 'next/server'
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { put } from '@vercel/blob'
import { prisma } from '@/lib/prisma'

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

    // Upload to Vercel Blob
    const blob = await put(`signatures/${userId}-${Date.now()}-${file.name}`, file, {
      access: 'public',
      contentType: file.type
    })

    // Save the returned Blob URL to the database
    await prisma.user.update({
      where: { id: userId },
      data: { signatureUrl: blob.url }
    })

    return NextResponse.json({ success: true, fileName: blob.url, url: blob.url })
  } catch (error: any) {
    console.error('Error uploading signature:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
