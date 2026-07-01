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
      createdAt: 'desc'
    },
    include: {
      journalLines: true
    }
  });

  // Auto-seed main categories if the ledger is completely empty
  if (accounts.length === 0) {
    const mainCategoriesList = [
      { accountNumber: "1101", name: "FURNITURE & FIXTURES", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1104", name: "MACHINERY & EQUIPMENT", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1105", name: "MOTOR VEHICLES", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1110", name: "OFFICE EQUIPMENTS", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1201", name: "CASH", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1202", name: "BANK", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1203", name: "PDC RECEIVED", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1205", name: "DEBTORS", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1207", name: "ADVANCES & OTHER RECEIVABLE", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1215", name: "LABOUR GUARANTEE", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1228", name: "PREPAID EXPENSES", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1229", name: "PREPAID INTEREST", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1230", name: "PREPAID INSURANCE", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1231", name: "PREPAID RENT", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1250", name: "INVENTORY", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      
      { accountNumber: "2103", name: "PDC ISSUED", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2110", name: "CAR LOAN", type: "LIABILITY", subType: "LONG_TERM_LIABILITY", isControlAccount: true },
      { accountNumber: "2201", name: "ACCUMULATED DEP'N", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2203", name: "ACCUMULATED DEP'N - EQUIP& FUR", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2204", name: "RENT PAYABLE", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2205", name: "CREDITORS", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2305", name: "PROVISION FOR EXPENSES", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2909", name: "VAT ACCOUNT", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2910", name: "CORPORATE TAX ACCOUNT", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      
      { accountNumber: "3101", name: "CAPITAL", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      { accountNumber: "3102", name: "OWNERS EQUITY ACCOUNT", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      { accountNumber: "3901", name: "RETAINED EARNINGS", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      
      { accountNumber: "4101", name: "SALES", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      { accountNumber: "4102", name: "SALES RETURN & DISCOUNT", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      { accountNumber: "4103", name: "SALES RETURN", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      { accountNumber: "4301", name: "OTHER INCOME", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      
      { accountNumber: "5101", name: "COST OF SALES", type: "EXPENSE", subType: "COST_OF_SALES", isControlAccount: true },
      { accountNumber: "5301", name: "OTHER COST SALES", type: "EXPENSE", subType: "COST_OF_SALES", isControlAccount: true },
      
      { accountNumber: "6101", name: "GENERAL EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6104", name: "DEPRECIATION EXPENSE", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6105", name: "INSURANCE EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6106", name: "PETROL EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6107", name: "SALARY & WAGES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6109", name: "DEPRECIATION EXPENSE - FUR & FIX", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6110", name: "MARKETING & DISTRIBUTION EXP", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6111", name: "CAR MAINTENANCE", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6112", name: "ALLOWANCE FOR DOUBTFUL ACCOUNT", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6113", name: "RENT EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6114", name: "BANK CHARGES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6120", name: "FINANCE COST", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
    ];

    await prisma.$transaction(
      mainCategoriesList.map(acc => 
        prisma.ledgerAccount.create({ data: { ...acc, isActive: true } })
      )
    );

    accounts = await prisma.ledgerAccount.findMany({
      orderBy: { createdAt: 'desc' },
      include: { journalLines: true }
    });
  }

  // Group sub-ledgers under their main categories so the tree structure is maintained
  const mainCategories = accounts.filter(a => a.isControlAccount);
  const subCategories = accounts.filter(a => !a.isControlAccount);

  // Helper to get the most recent creation date for a main category OR any of its sub-ledgers
  const getLatestDateForGroup = (mainAcc: any) => {
    const subs = subCategories.filter(sub => 
      sub.parentId === mainAcc.id || sub.accountNumber.startsWith(mainAcc.accountNumber)
    );
    const dates = [new Date(mainAcc.createdAt).getTime(), ...subs.map(s => new Date(s.createdAt).getTime())];
    return Math.max(...dates);
  };

  // Sort main categories so the ones with the most recently created items (either itself or a sub) appear first
  mainCategories.sort((a, b) => getLatestDateForGroup(b) - getLatestDateForGroup(a));

  let groupedAccounts: typeof accounts = [];
  
  // Build the final array: Main category followed by its sub-categories
  for (const main of mainCategories) {
    groupedAccounts.push(main);
    // Find and attach its sub-ledgers, sorted by account number
    const subs = subCategories.filter(sub => 
      sub.parentId === main.id || sub.accountNumber.startsWith(main.accountNumber)
    );
    subs.sort((a, b) => a.accountNumber.localeCompare(b.accountNumber));
    groupedAccounts.push(...subs);
  }

  // Append any orphaned sub-categories at the very end just in case
  const groupedSubIds = new Set(groupedAccounts.filter(a => !a.isControlAccount).map(a => a.id));
  const orphanedSubs = subCategories.filter(a => !groupedSubIds.has(a.id));
  groupedAccounts.push(...orphanedSubs);

  // We only pass the main categories to the dialog so users can select them.
  const mainCategoriesList = accounts.filter(a => a.isControlAccount);

  const dataWithBalances = groupedAccounts.map(account => {
    const totalDebit = account.journalLines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = account.journalLines.reduce((sum, line) => sum + line.credit, 0);
    let balance = 0;
    
    if (account.type === "ASSET" || account.type === "EXPENSE") {
      balance = totalDebit - totalCredit;
    } else {
      balance = totalCredit - totalDebit;
    }

    return {
      ...account,
      balance
    };
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial Foundation"
        title="Chart of Accounts"
        description="Master ledger list showing main categories and their sub-ledgers."
        icon={BookOpen}
      >
        <div className="flex items-center gap-3">
          <Button asChild variant="outline" className="h-12 border-[#17686F]/20 text-[#17686F] rounded-xl hover:bg-[#17686F]/5 hover:text-[#17686F] transition-all shadow-sm font-bold uppercase tracking-widest text-[11px] px-6 gap-2">
            <a href="/dashboard/accounts/reports/subledger">
              <BookOpen className="h-4 w-4" /> Subledger Report
            </a>
          </Button>
          <Button variant="outline" className="h-12 border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 hover:text-[#17686F] hover:border-[#17686F]/30 transition-all shadow-sm font-bold uppercase tracking-widest text-[11px] px-6 gap-2">
            <Import className="h-4 w-4" /> CSV Import
          </Button>
          <CreateAccountDialog mainCategories={mainCategoriesList} />
        </div>
      </PageHeader>

      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable 
          columns={columns} 
          data={dataWithBalances} 
          filterColumn="name" 
          searchPlaceholder="Search accounts by name or code..." 
        />
      </div>
    </div>
  )
}
