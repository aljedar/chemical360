import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { Receipt } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { getVendorPayments } from "@/app/actions/vendor"
import { RecordVendorPaymentDialog } from "@/components/accounts/record-vendor-payment-dialog"

export default async function VendorPaymentsPage() {
  const data = await getVendorPayments();

  // Fetch data for the dialog
  const bills = await prisma.vendorBill.findMany({
    where: { status: { in: ["POSTED", "OPEN", "PARTIAL", "BILLED", "APPROVED"] } },
    select: { id: true, billNumber: true, amount: true, amountPaid: true, vendorName: true },
    orderBy: { date: 'desc' }
  });

  const accounts = await prisma.ledgerAccount.findMany({
    where: { 
      OR: [
        { subType: { in: ["CASH", "BANK", "CURRENT_ASSET"] } },
        { name: { contains: "PDC", mode: "insensitive" } },
        { accountNumber: { startsWith: "2103" } }
      ],
      isActive: true
    },
    select: { id: true, name: true, accountNumber: true, subType: true },
    orderBy: { accountNumber: 'asc' }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Accounts Payable"
        title="Vendor Payments"
        description="Track all outgoing payments made to suppliers and see their double-entry journals."
        icon={Receipt}
      >
        <div className="flex items-center gap-3">
          <RecordVendorPaymentDialog bills={bills} accounts={accounts} />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-8">
          <DataTable columns={columns} data={data} filterColumn="paymentNumber" />
        </div>
      </div>
    </div>
  )
}
