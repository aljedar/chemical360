import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export async function GET() {
  const clients = await prisma.client.count()
  const enquiries = await prisma.enquiry.count()
  
  return NextResponse.json({
    env_db: process.env.DATABASE_URL,
    clients,
    enquiries,
    cwd: process.cwd(),
  })
}
