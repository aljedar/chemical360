export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { DeliveryNoteDocument } from "@/components/documents/delivery-note-document"
import { getDeliveryOrder } from "@/app/actions/delivery-order"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const deliveryOrder = await getDeliveryOrder(params.id)

    if (!deliveryOrder) {
      return new NextResponse(JSON.stringify({ error: "Delivery Order not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const buffer = await renderToBuffer(
      <DeliveryNoteDocument deliveryOrder={deliveryOrder} />
    )
    
    const fileName = `DeliveryNote-${deliveryOrder.doNumber}.pdf`

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
