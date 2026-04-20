export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { ProductSpecDocument } from "@/components/item-master/product-spec-document"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { prisma } = await import("@/lib/prisma");
    const item = await prisma.itemMaster.findUnique({
      where: { id: params.id },
      include: {
        boqItems: { orderBy: { id: 'asc' } },
      }
    })

    if (!item) {
      return new NextResponse(JSON.stringify({ error: "Item not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const buffer = await renderToBuffer(
      <ProductSpecDocument item={item} boqItems={item.boqItems} />
    )
    
    const fileName = `ProductSpec-${item.itemCode}.pdf`

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": buffer.length.toString(),
      },
    })
  } catch (error: unknown) {
    console.error("PDF Generation Error:", error)
    return new NextResponse(JSON.stringify({ error: (error as Error).message || "Failed to generate PDF" }), { 
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}
