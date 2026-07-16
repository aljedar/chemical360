import { NextResponse } from 'next/server'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'

export async function POST(request: Request) {
  try {
    const data = await request.formData()
    const file: File | null = data.get('file') as unknown as File
    const userId: string | null = data.get('userId') as string

    if (!file || !userId) {
      return NextResponse.json({ success: false, error: 'File or userId missing' }, { status: 400 })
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
