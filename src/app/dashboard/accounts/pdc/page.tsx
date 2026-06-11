import { prisma } from "@/lib/prisma"
import { getPDCs } from "@/app/actions/pdc"
import { PageHeader } from "@/components/layout/page-header"
import { WalletCards, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PdcClient } from "./pdc-client"

export default async function PDCManagementPage() {
  const { receipts, payments } = await getPDCs();
  
  // Fetch active bank accounts to be used when clearing cheques
  const bankAccounts = await prisma.ledgerAccount.findMany({
    where: { 
      type: "ASSET", 
      subType: "BANK",
      isActive: true 
    }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/accounts">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Treasury"
          title="Post-Dated Cheques"
          description="Manage cheques moving in and out of PDC Received and PDC Issued accounts."
          icon={WalletCards}
        />
      </div>

      <PdcClient 
        initialReceipts={receipts} 
        initialPayments={payments} 
        bankAccounts={bankAccounts} 
      />
    </div>
  )
}
