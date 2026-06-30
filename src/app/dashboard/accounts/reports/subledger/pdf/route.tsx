export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { SubledgerDocument } from "@/components/accounts/subledger-document"
import { getSubledgerSummary } from "@/app/actions/reports"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')
    
    const startDate = startDateParam ? new Date(startDateParam) : undefined
    const endDate = endDateParam ? new Date(endDateParam) : undefined

    const data = await getSubledgerSummary(startDate, endDate)

    const stream = await renderToStream(
      <SubledgerDocument 
        data={data}
        startDate={startDate}
        endDate={endDate}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Subledger_Report.pdf"`
      }
    })
  } catch (error) {
    console.error("PDF generation failed:", error)
    return new NextResponse("Failed to generate PDF", { status: 500 })
  }
}
