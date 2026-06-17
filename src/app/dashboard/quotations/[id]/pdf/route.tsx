export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { QuotationDocument } from "@/components/quotations/quotation-document"
import { NextResponse } from "next/server"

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

    const { origin } = new URL(req.url)
    const headerUrl = `${origin}/pdf-header.png`
    const footerUrl = `${origin}/pdf-footer.png`
    const logoUrl = `${origin}/logo-jsf.png`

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
