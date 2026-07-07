import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { FileText } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { getVendorBills } from "@/app/actions/vendor"
import { CreateVendorBillDialog } from "@/components/accounts/create-vendor-bill-dialog"

export const dynamic = "force-dynamic"

export default async function VendorBillsPage() {
  const bills = await getVendorBills()

  // Accounts for the Create Bill dialog (expense / AP selection)
  const allAccounts = await prisma.ledgerAccount.findMany({
    orderBy: { accountNumber: "asc" }
  })

  // Bank / cash accounts for the Pay Bill dialog
  const bankAccounts = await prisma.ledgerAccount.findMany({
    where:   { subType: { in: ["CASH", "BANK", "CURRENT_ASSET"] }, isActive: true },
    select:  { id: true, name: true, accountNumber: true, subType: true },
    orderBy: { accountNumber: "asc" }
  })

  // Inject _accounts into each row so the PayBillDialog inside columns can access them
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const data = bills.map(b => ({ ...b, _accounts: bankAccounts })) as any[]


  // Summary stats
  const totalOutstanding = bills.reduce((s, b) => s + (b.amount - b.amountPaid), 0)
  const totalPaid        = bills.reduce((s, b) => s + b.amountPaid, 0)
  const openCount        = bills.filter(b => b.status === "OPEN" || b.status === "PARTIAL").length

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader
        tagline="Accounts Payable"
        title="Vendor Bills"
        description="Track all incoming invoices and bills from suppliers."
        icon={FileText}
      >
        <div className="flex items-center gap-3">
          <CreateVendorBillDialog accounts={allAccounts} />
        </div>
      </PageHeader>

      {/* Summary strip */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm px-6 py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center">
            <FileText className="h-5 w-5 text-blue-500" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Open Bills</p>
            <p className="text-2xl font-black text-slate-900">{openCount}</p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-red-100 shadow-sm px-6 py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-red-50 flex items-center justify-center">
            <FileText className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-red-400">AP Outstanding</p>
            <p className="text-2xl font-black text-red-600 font-mono">
              AED {totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm px-6 py-4 flex items-center gap-4">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
            <FileText className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Total Paid</p>
            <p className="text-2xl font-black text-emerald-700 font-mono">
              AED {totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-8">
          <DataTable columns={columns} data={data} filterColumn="vendorName" />
        </div>
      </div>
    </div>
  )
}
