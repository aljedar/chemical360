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
    const asOfDateParam = searchParams.get('asOfDate')
    const asOfDate = asOfDateParam ? new Date(asOfDateParam) : undefined

    const { details, summary } = await getApAgingReport(asOfDate)

    const stream = await renderToStream(
      <ApAgingDocument
        details={details}
        summary={summary}
        asOfDate={asOfDate}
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
