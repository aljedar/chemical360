export const dynamic = "force-dynamic"
export const maxDuration = 60 // Allow 60s for Puppeteer in Vercel Hobby

import { NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { generatePdfFromUrl } from "@/lib/pdf/get-browser"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const sessionAuth = await getServerSession(authOptions)
    if (!sessionAuth) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    }

    const { prisma } = await import("@/lib/prisma")
    const deliveryOrder = await prisma.deliveryOrder.findUnique({
      where: { id: params.id },
      select: { doNumber: true },
    })

    if (!deliveryOrder) {
      return new NextResponse(JSON.stringify({ error: "Delivery Order not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      })
    }

    const cookieHeader = req.headers.get("cookie") || ""
    const protocol = req.headers.get("x-forwarded-proto") || "http"
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host")
    const origin = `${protocol}://${host}`

    const buffer = await generatePdfFromUrl(
      `${origin}/print/delivery-orders/${params.id}`,
      cookieHeader
    )

    const fileName = `DeliveryNote-${deliveryOrder.doNumber}.pdf`

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    })
  } catch (error: unknown) {
    console.error("PDF Generation Error:", error)
    return new NextResponse(
      JSON.stringify({ error: (error as Error).message || "Failed to generate PDF" }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    )
  }
}

