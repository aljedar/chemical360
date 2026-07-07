import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const entityId = searchParams.get("entityId")

  if (!entityId) {
    return NextResponse.json({ error: "Missing entityId" }, { status: 400 })
  }

  try {
    const logs = await prisma.auditLog.findMany({
      where: { entityId },
      orderBy: { createdAt: "desc" },
    })
    return NextResponse.json(logs)
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch logs" }, { status: 500 })
  }
}
