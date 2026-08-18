export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { TrialBalanceDocument } from "@/components/accounts/trial-balance-document"
import { getTrialBalance } from "@/app/actions/reports"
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

    const allBalances = await getTrialBalance(startDate, endDate)
    const activeBalances = allBalances.filter(b => Math.abs(b.netBalance) > 0.01)

    let totalDebit = 0
    let totalCredit = 0

    for (const b of activeBalances) {
      if (["ASSET", "EXPENSE"].includes(b.type)) {
        if (b.netBalance > 0) totalDebit += b.netBalance
        else totalCredit += Math.abs(b.netBalance)
      } else {
        if (b.netBalance > 0) totalCredit += b.netBalance
        else totalDebit += Math.abs(b.netBalance)
      }
    }

    const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01

    const stream = await renderToStream(
      <TrialBalanceDocument
        balances={activeBalances}
        asOfDate={endDate || startDate}
        totalDebit={totalDebit}
        totalCredit={totalCredit}
        isBalanced={isBalanced}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="Trial_Balance_Report.pdf"`
      }
    })
  } catch (error) {
    console.error("Trial Balance PDF generation failed:", error)
    return new NextResponse("Failed to generate PDF", { status: 500 })
  }
}
