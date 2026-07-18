import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) {
      return new NextResponse("Unauthorized", { status: 401 })
    }
    const file = await prisma.fileStorage.findUnique({
      where: { id: params.id }
    })

    if (!file) {
      return new NextResponse("File not found", { status: 404 })
    }

    const safeMimeTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'image/gif']
    const disposition = safeMimeTypes.includes(file.mimeType) ? 'inline' : 'attachment'

    return new NextResponse(Buffer.from(file.data), {
      headers: {
        "Content-Type": file.mimeType,
        "Content-Disposition": `${disposition}; filename="${file.name}"`,
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox;", // Extra layer of XSS protection
      },
    })
  } catch (error) {
    console.error("Error serving file:", error)
    return new NextResponse("Internal Server Error", { status: 500 })
  }
}
