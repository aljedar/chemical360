import { prisma } from "@/lib/prisma"
import { getUnreconciledLines, getReconciledLines } from "@/app/actions/banking"
import { PageHeader } from "@/components/layout/page-header"
import { Landmark, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ReconciliationClient } from "./reconciliation-client"
import { notFound } from "next/navigation"

export default async function BankReconciliationPage({ params }: { params: { accountId: string } }) {
  const account = await prisma.ledgerAccount.findUnique({
    where: { id: params.accountId }
  });

  if (!account) notFound();

  const unreconciled = await getUnreconciledLines(params.accountId);
  const reconciled = await getReconciledLines(params.accountId);

    const allBankAccounts = await prisma.ledgerAccount.findMany({
    where: {
      isActive: true,
      isControlAccount: false,
      OR: [
        { subType: { in: ["BANK", "CASH"] } },
        { accountNumber: "1201" }
      ]
    },
    select: { id: true, name: true, accountNumber: true }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/accounts/banking">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Bank Reconciliation"
          title={account.name}
          description={`Match system journal entries against your bank statement for ${account.accountNumber}.`}
          icon={Landmark}
        />
      </div>

      <ReconciliationClient 
        accountId={account.id} 
        initialUnreconciled={unreconciled} 
        initialReconciled={reconciled} 
        allBankAccounts={allBankAccounts}
      />
    </div>
  )
}