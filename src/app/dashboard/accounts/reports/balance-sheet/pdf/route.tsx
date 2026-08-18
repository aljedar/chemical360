export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { BalanceSheetDocument } from "@/components/accounts/balance-sheet-document"
import { getBalanceSheet } from "@/app/actions/reports"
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

    const bs = await getBalanceSheet(startDate, endDate)

    const stream = await renderToStream(
      <BalanceSheetDocument
        assets={bs.assets}
        liabilities={bs.liabilities}
        equity={bs.equities}
        totalAssets={bs.totalAssets}
        totalLiabilities={bs.totalLiabilities}
        totalEquity={bs.totalEquity}
        asOfDate={endDate || startDate}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Balance_Sheet_Report.pdf"`
      }
    })
  } catch (error) {
    console.error("Balance Sheet PDF generation failed:", error)
    return new NextResponse("Failed to generate PDF", { status: 500 })
  }
}
