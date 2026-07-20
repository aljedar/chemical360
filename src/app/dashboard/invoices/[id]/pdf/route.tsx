export const dynamic = "force-dynamic"
export const maxDuration = 60; // Allow 60s for Puppeteer in Vercel Hobby

import { NextResponse } from "next/server"
import puppeteer from "puppeteer-core"
import chromium from "@sparticuz/chromium-min"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const { prisma } = await import("@/lib/prisma");
    const invoice = await prisma.invoice.findUnique({
      where: { id: params.id },
      select: { invoiceNumber: true, type: true }
    })

    if (!invoice) {
      return new NextResponse(JSON.stringify({ error: "Invoice not found" }), { 
        status: 404,
        headers: { "Content-Type": "application/json" }
      })
    }

    const type = invoice.type as "TAX" | "PROFORMA"

    // Configure Puppeteer options (Local Dev vs Vercel Production)
    const isLocal = process.env.NODE_ENV === "development" || !process.env.VERCEL;
    
    const options = isLocal
      ? {
          args: [],
          executablePath: "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          headless: true as const,
        }
      : {
          args: chromium.args,
          executablePath: await chromium.executablePath(
            "https://github.com/Sparticuz/chromium/releases/download/v132.0.0/chromium-v132.0.0-pack.tar"
          ),
          headless: true,
        };

    const browser = await puppeteer.launch(options);
    const page = await browser.newPage();
    
    // Pass cookies to Puppeteer so it can authenticate the request
    const cookieHeader = req.headers.get("cookie") || "";
    if (cookieHeader) {
      await page.setExtraHTTPHeaders({ cookie: cookieHeader });
    }

    // Visit the isolated HTML print view
    const protocol = req.headers.get("x-forwarded-proto") || "http";
    const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
    const origin = `${protocol}://${host}`;

    await page.goto(`${origin}/print/invoices/${params.id}`, {
      waitUntil: "networkidle0",
    });

    // Generate pixel-perfect A4 PDF with background graphics enabled and zero margins
    const buffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "0px",
        bottom: "0px",
        left: "0px",
        right: "0px",
      },
    });

    await browser.close();
    
    const fileName = `${type === "TAX" ? "TaxInvoice" : "ProformaInvoice"}-${invoice.invoiceNumber}.pdf`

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
