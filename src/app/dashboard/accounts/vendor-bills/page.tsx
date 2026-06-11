import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { FileText } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { getVendorBills } from "@/app/actions/vendor"
import { CreateVendorBillDialog } from "@/components/accounts/create-vendor-bill-dialog"

export default async function VendorBillsPage() {
  const data = await getVendorBills();

  const accounts = await prisma.ledgerAccount.findMany({
    orderBy: { accountNumber: 'asc' }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Accounts Payable"
        title="Vendor Bills"
        description="Track all incoming invoices and bills from suppliers."
        icon={FileText}
      >
        <div className="flex items-center gap-3">
          <CreateVendorBillDialog accounts={accounts} />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-8">
          <DataTable columns={columns} data={data} filterColumn="vendorName" />
        </div>
      </div>
    </div>
  )
}
