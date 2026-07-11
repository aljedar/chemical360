export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { PurchaseOrderDocument } from "@/components/documents/purchase-order-document"
import { NextResponse } from "next/server"
import fs from 'fs'
import path from 'path'

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { prisma } = await import("@/lib/prisma");
    const po = await prisma.purchaseOrder.findUnique({
      where: { id: params.id },
      include: {
        supplier: true,
        items: { 
          include: { 
            itemMaster: true 
          } 
        }
      }
    })

    if (!po) {
      return new NextResponse(JSON.stringify({ error: "Purchase Order not found" }), { 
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

    const headerPath = path.join(process.cwd(), 'public', 'po-header.png');
    const footerPath = path.join(process.cwd(), 'src', 'assets', 'po-footer.png');
    const logoPath = path.join(process.cwd(), 'src', 'assets', 'logo-jsf.png');
    const sealPath = path.join(process.cwd(), 'public', 'jsf-seal.png');

    const headerUrl = getBase64Image(headerPath);
    const footerUrl = getBase64Image(footerPath);
    const logoUrl = getBase64Image(logoPath);
    const sealUrl = getBase64Image(sealPath);

    const buffer = await renderToBuffer(
      <PurchaseOrderDocument 
        po={po} 
        headerUrl={headerUrl}
        footerUrl={footerUrl}
        logoUrl={logoUrl}
        sealUrl={sealUrl}
      />
    )
    
    const fileName = `PurchaseOrder-${po.poNumber}.pdf`

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${fileName}"`,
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
