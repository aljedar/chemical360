export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { InvoiceDocument } from "@/components/documents/invoice-document"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { prisma } = await import("@/lib/prisma");
    const invoice = await prisma.invoice.findUnique({
      where: { id: params.id },
      include: {
        jobOrder: {
          include: {
            quotation: {
              include: { enquiry: { include: { client: true } } }
            },
            items: { include: { itemMaster: true } }
          }
        },
        quotation: {
          include: { 
            enquiry: { include: { client: true } },
            quotationItems: true 
          }
        },
        deliveryOrder: {
          include: {
            items: {
              include: { jobOrderItem: { include: { itemMaster: true } } }
            }
          }
        }
      }
    })

    if (!invoice) {
      return new NextResponse(JSON.stringify({ error: "Invoice not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const type = invoice.type as "TAX" | "PROFORMA"

    const path = await import("path")
    const headerPath = path.join(process.cwd(), "public", "pdf-header.png")
    const footerPath = path.join(process.cwd(), "public", "pdf-footer.png")
    const logoPath = path.join(process.cwd(), "public", "logo-jsf.png")

    // Use renderToBuffer for reliable PDF delivery in Next.js App Router
    const buffer = await renderToBuffer(
      <InvoiceDocument 
        invoice={invoice} 
        type={type}
        headerUrl={headerPath}
        footerUrl={footerPath}
        logoUrl={logoPath}
      />
    )
    
    const fileName = `${type === "TAX" ? "TaxInvoice" : "ProformaInvoice"}-${invoice.invoiceNumber}.pdf`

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
