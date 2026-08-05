export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { ArAgingDocument } from "@/components/accounts/ar-aging-document"
import { getArAgingReport } from "@/app/actions/reports"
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

    const { details, summary } = await getArAgingReport(asOfDate)

    const stream = await renderToStream(
      <ArAgingDocument
        details={details}
        summary={summary}
        asOfDate={asOfDate}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="AR_Aging_Report.pdf"`
      }
    })
  } catch (error) {
    console.error("AR Aging PDF Generation Error:", error)
    return new NextResponse(JSON.stringify({ error: "Failed to generate AR Aging PDF" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}
