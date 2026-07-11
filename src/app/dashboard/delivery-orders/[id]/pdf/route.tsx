export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { DeliveryNoteDocument } from "@/components/documents/delivery-note-document"
import { getDeliveryOrder } from "@/app/actions/delivery-order"
import { NextResponse } from "next/server"
import fs from 'fs'
import path from 'path'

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

    const getBase64Image = (filePath: string) => {
      try {
        const bitmap = fs.readFileSync(filePath);
        const ext = path.extname(filePath).slice(1);
        const base64 = Buffer.from(bitmap).toString('base64');
        return `data:image/${ext};base64,${base64}`;
      } catch (e) {
        console.error(`Failed to load image: ${filePath}`);
        return '';
      }
    };

    const headerPath = path.join(process.cwd(), 'src', 'assets', 'do-header.png');
    const footerPath = path.join(process.cwd(), 'src', 'assets', 'do-footer.png');

    const headerUrl = getBase64Image(headerPath);
    const footerUrl = getBase64Image(footerPath);

    const buffer = await renderToBuffer(
      <DeliveryNoteDocument 
        deliveryOrder={deliveryOrder} 
        headerUrl={headerUrl}
        footerUrl={footerUrl}
      />
    )
    
    const fileName = `DeliveryNote-${deliveryOrder.doNumber}.pdf`

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        "Pragma": "no-cache",
        "Expires": "0",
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
