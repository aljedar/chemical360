import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { FileText, Plus } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { CreateJournalDialog } from "@/components/accounts/create-journal-dialog"

export default async function JournalEntriesPage() {
  const entries = await prisma.journalEntry.findMany({
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      lines: true
    }
  });

  const accounts = await prisma.ledgerAccount.findMany({
    orderBy: { accountNumber: 'asc' },
    select: { id: true, name: true, accountNumber: true, type: true }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Core Accounting"
        title="Journal Entries"
        description="Double-entry ledger of all financial transactions."
        icon={FileText}
      >
        <div className="flex items-center gap-3">
          <CreateJournalDialog accounts={accounts} />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable 
          columns={columns} 
          data={entries} 
          filterColumn="description" 
          searchPlaceholder="Search journal entries..." 
        />
      </div>
    </div>
  )
}
