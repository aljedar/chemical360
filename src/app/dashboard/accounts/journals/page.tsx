import { prisma } from "@/lib/prisma"
import { JournalsTable } from "./journals-table"
import { FileText, Plus } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { CreateJournalDialog } from "@/components/accounts/create-journal-dialog"

export const dynamic = "force-dynamic"

export default async function JournalEntriesPage() {
  const entries = await prisma.journalEntry.findMany({
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      lines: {
        include: {
          account: {
            select: { name: true, accountNumber: true }
          }
        }
      },
      paymentReceipt: true,
      vendorPayment: true
    }
  });

  const accounts = await prisma.ledgerAccount.findMany({
    where: { isActive: true },
    orderBy: { accountNumber: 'asc' },
    select: { id: true, name: true, accountNumber: true, type: true, parentId: true, isControlAccount: true }
  });

  const clients = await prisma.client.findMany({
    select: { id: true, name: true, clientCode: true }
  });

  const suppliers = await prisma.supplier.findMany({
    select: { id: true, name: true, supplierCode: true }
  });

  const invoices = await prisma.invoice.findMany({
    where: { NOT: { status: "PAID" } },
    select: { id: true, invoiceNumber: true, amount: true, amountPaid: true, clientName: true }
  });

  const bills = await prisma.vendorBill.findMany({
    where: { NOT: { status: "PAID" } },
    select: { id: true, billNumber: true, amount: true, amountPaid: true, vendorName: true }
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
          <CreateJournalDialog 
            accounts={accounts} 
            clients={clients}
            suppliers={suppliers}
            invoices={invoices}
            bills={bills}
          />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <JournalsTable 
          entries={entries} 
          accounts={accounts} 
          clients={clients} 
          suppliers={suppliers} 
          invoices={invoices} 
          bills={bills} 
        />
      </div>
    </div>
  )
}
