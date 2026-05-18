export const dynamic = "force-dynamic"
import { renderToBuffer } from "@react-pdf/renderer"
import { BlueprintDocument } from "@/components/documents/blueprint-document"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const buffer = await renderToBuffer(<BlueprintDocument />)
    
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="ARC-System-Manual.pdf"`,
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
