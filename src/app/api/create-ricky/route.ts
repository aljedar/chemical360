import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const user = await prisma.user.upsert({
      where: { email: 'ricky@jsfgroups.com' },
      update: { 
        role: 'ADMIN', 
        name: 'Ricky',
        id: 'cmq2ricky000001adminjsfg'
      },
      create: {
        id: 'cmq2ricky000001adminjsfg',
        email: 'ricky@jsfgroups.com',
        name: 'Ricky',
        role: 'ADMIN',
      },
    })
    
    return NextResponse.json({ success: true, user })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
