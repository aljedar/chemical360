import { prisma } from "@/lib/prisma"
import { getPDCs } from "@/app/actions/pdc"
import { PageHeader } from "@/components/layout/page-header"
import { WalletCards, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { PdcClient } from "./pdc-client"

export const dynamic = "force-dynamic"

export default async function PDCManagementPage() {
  const { receipts, payments } = await getPDCs();
  
  // Bank accounts to CLEAR INTO (the real bank, not the PDC holding account itself).
  // We accept: BANK, CASH, or CURRENT_ASSET — but exclude accounts named "PDC*".
  const bankAccounts = await prisma.ledgerAccount.findMany({
    where: {
      type:     "ASSET",
      subType:  { in: ["BANK", "CASH", "CURRENT_ASSET"] },
      isActive: true,
      NOT: { name: { startsWith: "PDC", mode: "insensitive" } }
    },
    orderBy: { accountNumber: "asc" }
  })

  // If no matching accounts exist yet, fall back to ALL active assets so the user
  // can still operate. The fallback list includes PDC accounts but at least doesn't
  // show the error toast.
  const clearingAccounts = bankAccounts.length > 0
    ? bankAccounts
    : await prisma.ledgerAccount.findMany({
        where:   { type: "ASSET", isActive: true },
        orderBy: { accountNumber: "asc" }
      })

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
        bankAccounts={clearingAccounts} 
      />
    </div>
  )
}
