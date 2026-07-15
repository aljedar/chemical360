import { NextResponse } from "next/server"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

export async function GET() {
  try {
    const pos = await prisma.purchaseOrder.findMany({
      orderBy: { createdAt: 'asc' }
    })

    let updateCount = 0
    const sequences: Record<string, number> = {}

    for (const po of pos) {
      if (po.poNumber && po.poNumber.startsWith('JSF/PO/')) {
        const parts = po.poNumber.split('/')
        if (parts.length === 4) {
          const year = parts[2]
          const seq = parseInt(parts[3], 10)
          if (!isNaN(seq)) {
            if (!sequences[year] || seq > sequences[year]) {
              sequences[year] = seq
            }
          }
        }
      }
    }

    const updates = []

    for (const po of pos) {
      if (!po.poNumber.startsWith('JSF/PO/')) {
        const yearStr = new Date(po.createdAt).getFullYear().toString().slice(-2)
        
        if (!sequences[yearStr]) {
          sequences[yearStr] = 0
        }
        
        sequences[yearStr]++
        const nextSeq = sequences[yearStr]
        
        const newPoNumber = `JSF/PO/${yearStr}/${nextSeq.toString().padStart(3, '0')}`
        
        updates.push({ old: po.poNumber, new: newPoNumber })
        
        await prisma.purchaseOrder.update({
          where: { id: po.id },
          data: { poNumber: newPoNumber }
        })
        
        updateCount++
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Migrated ${updateCount} Purchase Orders.`,
      updates
    })
  } catch (error: any) {
    console.error("Migration error:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
