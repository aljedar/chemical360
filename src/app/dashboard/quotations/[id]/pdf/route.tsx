export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { QuotationDocument } from "@/components/quotations/quotation-document"
import { NextResponse } from "next/server"
import fs from 'fs'
import path from 'path'

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { prisma } = await import("@/lib/prisma");
    const quotation = await prisma.quotation.findUnique({
      where: { id: params.id },
      include: {
        enquiry: {
          include: { client: true }
        },
        quotationItems: true,
      }
    })

    if (!quotation) {
      return new NextResponse(JSON.stringify({ error: "Quotation not found" }), { 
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

    // Hardcoded paths for Vercel NFT (Node File Trace) - using src/assets guarantees inclusion in lambda
    const headerPath = path.join(process.cwd(), 'src', 'assets', 'pdf-header.png');
    const footerPath = path.join(process.cwd(), 'src', 'assets', 'pdf-footer.png');
    const logoPath = path.join(process.cwd(), 'src', 'assets', 'logo-jsf.png');

    const headerUrl = getBase64Image(headerPath);
    const footerUrl = getBase64Image(footerPath);
    const logoUrl = getBase64Image(logoPath);

    // Use renderToBuffer for more reliable PDF delivery in Next.js App Router
    const buffer = await renderToBuffer(
      <QuotationDocument 
        quotation={quotation} 
        client={quotation.enquiry?.client} 
        items={quotation.quotationItems} 
        headerUrl={headerUrl}
        footerUrl={footerUrl}
        logoUrl={logoUrl}
      />
    )
    
    const enquiryNum = quotation.enquiry?.enquiryNumber || quotation.quotationNumber || quotation.id.substring(0, 8).toUpperCase()
    const fileName = `Quotation-${enquiryNum}-v${quotation.version || 1}.pdf`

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
