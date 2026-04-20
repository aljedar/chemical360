export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { OperationListDocument } from "@/components/item-master/operation-list-document"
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
        operations: { orderBy: { stepNo: 'asc' } },
      }
    })

    if (!item) {
      return new NextResponse(JSON.stringify({ error: "Item not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const buffer = await renderToBuffer(
      <OperationListDocument item={item} operations={item.operations} />
    )
    
    const fileName = `OperationList-${item.itemCode}.pdf`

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
