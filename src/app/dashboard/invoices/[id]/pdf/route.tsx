export const dynamic = "force-dynamic"
import React from 'react'
import { renderToBuffer } from "@react-pdf/renderer"
import { InvoiceDocument } from "@/components/documents/invoice-document"
import { NextResponse } from "next/server"
import fs from 'fs'
import path from 'path'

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

    const headerFile = type === 'TAX' ? 'tax-header.png' : 'piheader.png';
    const footerFile = type === 'TAX' ? 'tax-footer.png' : 'pifooter.png';
    const headerPath = path.join(process.cwd(), 'src', 'assets', headerFile);
    const footerPath = path.join(process.cwd(), 'src', 'assets', footerFile);
    const sealPath = path.join(process.cwd(), 'public', 'jsf-seal.png');
    const logoPath = path.join(process.cwd(), 'src', 'assets', 'logo-jsf.png');

    const headerUrl = getBase64Image(headerPath);
    const footerUrl = getBase64Image(footerPath);
    const sealUrl = getBase64Image(sealPath);
    const logoUrl = getBase64Image(logoPath);

    // Use renderToBuffer for reliable PDF delivery in Next.js App Router
    const buffer = await renderToBuffer(
      <InvoiceDocument 
        invoice={invoice} 
        type={type}
        headerUrl={headerUrl}
        footerUrl={footerUrl}
        sealUrl={sealUrl}
        logoUrl={logoUrl}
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
