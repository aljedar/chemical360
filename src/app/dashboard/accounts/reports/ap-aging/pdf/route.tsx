export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { ApAgingDocument } from "@/components/accounts/ap-aging-document"
import { getApAgingReport } from "@/app/actions/reports"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(request: Request) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const { searchParams } = new URL(request.url)
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')
    const startDate = startDateParam ? new Date(startDateParam) : undefined
    const endDate = endDateParam ? new Date(endDateParam) : undefined

    const { details, summary } = await getApAgingReport(startDate, endDate)

    const stream = await renderToStream(
      <ApAgingDocument
        details={details}
        summary={summary}
        asOfDate={endDate || startDate}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="AP_Aging_Report.pdf"`
      }
    })
  } catch (error) {
    console.error("AP Aging PDF Generation Error:", error)
    return new NextResponse(JSON.stringify({ error: "Failed to generate AP Aging PDF" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}
