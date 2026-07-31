import { getBankAccounts } from "@/app/actions/banking"
import { PageHeader } from "@/components/layout/page-header"
import { Landmark } from "lucide-react"
import { BankingOverviewClient } from "./banking-overview-client"

export default async function BankingPage() {
  const accounts = await getBankAccounts();

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Banking"
        title="Bank Accounts & Reconciliation"
        description="Manage your bank accounts, view live balances, and reconcile statements."
        icon={Landmark}
      />

      <BankingOverviewClient accounts={accounts} />
    </div>
  )
}
