import { getLedgerAccountsForReport, getLedgerDrillDown } from "@/app/actions/reports"
import { PageHeader } from "@/components/layout/page-header"
import { BookOpen } from "lucide-react"
import { LedgerReportClient } from "./ledger-report-client"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Account Ledger Report | CHEMICAL 360",
  description: "Account transaction ledger and reconciliation report",
}

interface PageProps {
  searchParams?: Promise<{
    accountCode?: string
    startDate?: string
    endDate?: string
    fy?: string
  }> | {
    accountCode?: string
    startDate?: string
    endDate?: string
    fy?: string
  }
}

export default async function AccountLedgerReportPage({ searchParams }: PageProps) {
  const resolvedParams = searchParams ? await Promise.resolve(searchParams) : {}
  const accounts = await getLedgerAccountsForReport()

  const defaultAccount = accounts[0]?.accountNumber || "1010"
  const accountCode = resolvedParams.accountCode || defaultAccount

  const fy = resolvedParams.fy || "ALL"
  let startDate = resolvedParams.startDate
  let endDate = resolvedParams.endDate

  if (!startDate || !endDate) {
    if (fy === "FY2025") {
      startDate = "2025-01-01"
      endDate = "2025-12-31"
    } else if (fy === "FY2026") {
      startDate = "2026-01-01"
      endDate = "2026-12-31"
    } else {
      // Default ALL TIME: shows all records from inception to future
      startDate = "2020-01-01"
      endDate = "2030-12-31"
    }
  }

  const initialData = await getLedgerDrillDown(accountCode, startDate, endDate)

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      <div className="flex items-center gap-6">
        <div className="w-16 h-16 rounded-[2rem] bg-[#17686F]/10 flex items-center justify-center flex-shrink-0">
          <BookOpen className="w-8 h-8 text-[#17686F]" />
        </div>
        <div>
          <h1 className="text-2xl font-black tracking-tight text-[#1D3534]">Account Ledger Report</h1>
          <p className="text-slate-500 font-medium">
            General Ledger movements, voucher audits, and bank reconciliation statements
          </p>
        </div>
      </div>

      <LedgerReportClient
        accounts={accounts}
        initialData={initialData}
        initialAccountCode={accountCode}
        initialStartDate={startDate}
        initialEndDate={endDate}
        initialFy={fy}
      />
    </div>
  )
}
