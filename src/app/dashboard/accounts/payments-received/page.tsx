import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { Receipt } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { getPaymentReceipts } from "@/app/actions/payments"
import { RecordPaymentDialog } from "@/components/accounts/record-payment-dialog"

export default async function PaymentsReceivedPage() {
  const data = await getPaymentReceipts();

  // Fetch data for the dialog
  const invoices = await prisma.invoice.findMany({
    where: { status: { in: ["ISSUED", "SENT", "PARTIAL", "DRAFT", "AUTHORIZED", "APPROVED"] } },
    select: { id: true, invoiceNumber: true, amount: true, amountPaid: true, clientName: true },
    orderBy: { issuedAt: 'desc' }
  });

  const accounts = await prisma.ledgerAccount.findMany({
    where: { subType: { in: ["CASH", "BANK", "CURRENT_ASSET"] } },
    select: { id: true, name: true, accountNumber: true, subType: true },
    orderBy: { accountNumber: 'asc' }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Accounts Receivable"
        title="Payments Received"
        description="Track all incoming payments from clients and see their double-entry journals."
        icon={Receipt}
      >
        <div className="flex items-center gap-3">
          <RecordPaymentDialog invoices={invoices} accounts={accounts} />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-8">
          <DataTable columns={columns} data={data} filterColumn="receiptNumber" />
        </div>
      </div>
    </div>
  )
}
