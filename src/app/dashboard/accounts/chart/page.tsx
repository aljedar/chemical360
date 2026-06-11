import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { CreateAccountDialog } from "@/components/accounts/create-account-dialog"
import { BookOpen, Import } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"

export default async function ChartOfAccountsPage() {
  let accounts = await prisma.ledgerAccount.findMany({
    orderBy: {
      accountNumber: 'asc'
    }
  });

  // Auto-seed dummy accounts if the ledger is completely empty
  if (accounts.length === 0) {
    const dummyAccounts = [
      { accountNumber: "1001", name: "Cash in Hand", type: "ASSET", subType: "CURRENT_ASSET" },
      { accountNumber: "1002", name: "Bank Account", type: "ASSET", subType: "CURRENT_ASSET" },
      { accountNumber: "1100", name: "Accounts Receivable (Debtors)", type: "ASSET", subType: "CURRENT_ASSET" },
      { accountNumber: "1200", name: "Inventory", type: "ASSET", subType: "CURRENT_ASSET" },
      { accountNumber: "2001", name: "Accounts Payable (Creditors)", type: "LIABILITY", subType: "CURRENT_LIABILITY" },
      { accountNumber: "2100", name: "VAT Payable", type: "LIABILITY", subType: "CURRENT_LIABILITY" },
      { accountNumber: "3000", name: "Retained Earnings", type: "EQUITY" },
      { accountNumber: "4000", name: "Sales Revenue", type: "REVENUE" },
      { accountNumber: "5000", name: "Cost of Goods Sold (COGS)", type: "EXPENSE", subType: "COST_OF_SALES" },
      { accountNumber: "6000", name: "General Expenses", type: "EXPENSE" },
    ];

    await prisma.$transaction(
      dummyAccounts.map(acc => 
        prisma.ledgerAccount.create({ data: { ...acc, isActive: true } })
      )
    );

    accounts = await prisma.ledgerAccount.findMany({
      orderBy: { accountNumber: 'asc' }
    });
  }

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial Foundation"
        title="Chart of Accounts"
        description="Master ledger list of all assets, liabilities, equity, revenue, and expenses."
        icon={BookOpen}
      >
        <div className="flex items-center gap-3">
          <Button variant="outline" className="h-12 border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 hover:text-[#17686F] hover:border-[#17686F]/30 transition-all shadow-sm font-bold uppercase tracking-widest text-[11px] px-6 gap-2">
            <Import className="h-4 w-4" /> CSV Import
          </Button>
          <CreateAccountDialog />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable 
          columns={columns} 
          data={accounts} 
          filterColumn="name" 
          searchPlaceholder="Search accounts by name..." 
        />
      </div>
    </div>
  )
}
