import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const status = searchParams.get("status")

  try {
    const pos = await prisma.purchaseOrder.findMany({
      where: status ? { controlStatus: status } : {},
      include: {
        supplier: true,
        items: true,
        jobOrder: {
          include: {
            quotation: {
              include: {
                enquiry: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(pos)
  } catch (error) {
    console.error("Failed to fetch purchase orders:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
