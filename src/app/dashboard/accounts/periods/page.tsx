import { prisma } from "@/lib/prisma"
import { getAccountingPeriods } from "@/app/actions/periods"
import { PageHeader } from "@/components/layout/page-header"
import { CalendarDays, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PeriodsClient } from "./periods-client"

export default async function AccountingPeriodsPage() {
  const periods = await getAccountingPeriods();

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/accounts">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </Link>
        <PageHeader 
          tagline="System Configuration"
          title="Accounting Periods"
          description="Manage financial periods. Closing a period prevents any new journal entries from being posted in that date range."
          icon={CalendarDays}
        />
      </div>

      <PeriodsClient initialPeriods={periods} />
    </div>
  )
}
