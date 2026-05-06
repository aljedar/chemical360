export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { GRNDocument } from "@/components/procurement/grn-document"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { prisma } = await import("@/lib/prisma")
    
    const grn = await prisma.goodsReceiptNotice.findUnique({
      where: { id: params.id },
      include: {
        purchaseOrder: {
          include: {
            supplier: true,
          }
        },
        items: {
          include: {
            poItem: true
          }
        }
      }
    })

    if (!grn) {
      return new NextResponse(JSON.stringify({ error: "Goods Receipt Notice not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const path = await import("path")
    const headerPath = path.join(process.cwd(), "public", "pdf-header.png")
    const footerPath = path.join(process.cwd(), "public", "pdf-footer.png")

    const buffer = await renderToBuffer(
      <GRNDocument 
        grn={grn} 
        supplier={grn.purchaseOrder.supplier} 
        po={grn.purchaseOrder} 
        items={grn.items}
        headerUrl={headerPath}
        footerUrl={footerPath}
      />
    )
    
    const fileName = `GRN-${grn.grnNumber}.pdf`

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${fileName}"`,
        "Content-Length": buffer.length.toString(),
      },
    })
  } catch (error: unknown) {
    console.error("GRN PDF Generation Error:", error)
    return new NextResponse(JSON.stringify({ error: (error as Error).message || "Failed to generate GRN PDF" }), { 
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}
