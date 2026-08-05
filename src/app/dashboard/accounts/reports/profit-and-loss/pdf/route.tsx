export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { ProfitAndLossDocument } from "@/components/accounts/profit-and-loss-document"
import { getProfitAndLoss } from "@/app/actions/reports"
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

    const pnl = await getProfitAndLoss(startDate, endDate)

    const stream = await renderToStream(
      <ProfitAndLossDocument
        revenues={pnl.revenues}
        cogs={pnl.cogs}
        expenses={pnl.operatingExpenses}
        totalRevenue={pnl.totalRevenue}
        totalCogs={pnl.totalCogs}
        grossProfit={pnl.grossProfit}
        totalExpenses={pnl.totalOperatingExpenses}
        netProfit={pnl.netProfit}
        startDate={startDate}
        endDate={endDate}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Profit_and_Loss_Report.pdf"`
      }
    })
  } catch (error) {
    console.error("Profit and Loss PDF generation failed:", error)
    return new NextResponse("Failed to generate PDF", { status: 500 })
  }
}
