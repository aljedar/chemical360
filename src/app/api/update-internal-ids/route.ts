import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const employees = await prisma.employee.findMany()

    let count = 0
    for (const emp of employees) {
      if (!emp.birthDate) {
        continue
      }

      const firstInitial = emp.name.trim().charAt(0).toUpperCase() || 'X'
      const lastInitial = emp.lastName?.trim().charAt(0).toUpperCase() || 'X'
      
      const bd = new Date(emp.birthDate)
      const dd = bd.getDate().toString().padStart(2, '0')
      const mm = (bd.getMonth() + 1).toString().padStart(2, '0')

      const internalId = `${firstInitial}${lastInitial}${dd}${mm}`

      await prisma.employee.update({
        where: { id: emp.id },
        data: { internalId }
      })
      count++
    }
    
    return NextResponse.json({ success: true, updated: count })
  } catch (error: any) {
    console.error("Migration error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
