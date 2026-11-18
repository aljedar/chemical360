export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { AccountLedgerDocument, ConsolidatedLedgerDocument } from "@/components/accounts/account-ledger-document"
import { getLedgerDrillDown, getAllActiveLedgersDrillDown } from "@/app/actions/reports"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(request: Request) {
  try {
    const sessionAuth = await getServerSession(authOptions)
    if (!sessionAuth) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" }
      })
    }

    const { searchParams } = new URL(request.url)
    const accountCode = searchParams.get("accountCode")
    const isAll = accountCode === "ALL" || searchParams.get("all") === "true"

    if (!accountCode && !isAll) {
      return new NextResponse("Account code parameter is required", { status: 400 })
    }

    const startDateParam = searchParams.get("startDate")
    const endDateParam = searchParams.get("endDate")
    const fyLabel = searchParams.get("fy") || undefined

    const startDate = startDateParam ? new Date(startDateParam) : undefined
    const endDate = endDateParam ? new Date(endDateParam) : undefined

    if (isAll) {
      const consolidatedData = await getAllActiveLedgersDrillDown(
        startDateParam || undefined,
        endDateParam || undefined
      )

      const stream = await renderToStream(
        <ConsolidatedLedgerDocument
          data={consolidatedData}
          startDate={startDate}
          endDate={endDate}
          fyLabel={fyLabel}
          generatedAt={new Date()}
        />
      )

      const filename = `Full_General_Ledger_Report_${fyLabel || "Export"}.pdf`

      return new NextResponse(stream as unknown as ReadableStream, {
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `inline; filename="${filename}"`
        }
      })
    }

    const data = await getLedgerDrillDown(accountCode!, startDateParam || undefined, endDateParam || undefined)
    if (!data) {
      return new NextResponse(`Account with code ${accountCode} not found`, { status: 404 })
    }

    const stream = await renderToStream(
      <AccountLedgerDocument
        data={data}
        startDate={startDate}
        endDate={endDate}
        fyLabel={fyLabel}
        generatedAt={new Date()}
      />
    )

    const safeAccountName = data.accountName.replace(/[^a-zA-Z0-9_-]/g, "_")
    const filename = `Account_Ledger_${data.accountCode}_${safeAccountName}.pdf`

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${filename}"`
      }
    })
  } catch (error) {
    console.error("Account Ledger PDF generation failed:", error)
    return new NextResponse("Failed to generate Account Ledger PDF", { status: 500 })
  }
}
