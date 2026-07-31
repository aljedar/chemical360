import { prisma } from "@/lib/prisma"
import { columns } from "./columns"
import { DataTable } from "../../enquiries/data-table"
import { CreateAccountDialog } from "@/components/accounts/create-account-dialog"
import { BookOpen, Import, Eye } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import { generateUniqueShortcode } from "@/lib/shortcode"

export const dynamic = "force-dynamic"

export default async function ChartOfAccountsPage({
  searchParams
}: {
  searchParams: { showInactive?: string }
}) {
  const showInactive = searchParams.showInactive === "true"

  let accounts = await prisma.ledgerAccount.findMany({
    where: showInactive ? {} : { isActive: true },
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      journalLines: {
        where: {
          journalEntry: {
            status: "POSTED"
          }
        }
      }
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
      { accountNumber: "2205", name: "CREDITORS", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2206", name: "POST DATED CHEQUES ISSUED", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2208", name: "ACCRUED EXPENSES", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2209", name: "ADVANCE RECEIVED FROM CUSTOMERS", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2210", name: "VAT PAYABLE", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      
      { accountNumber: "3101", name: "SHARE CAPITAL", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      { accountNumber: "3102", name: "RETAINED EARNINGS", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      
      { accountNumber: "4101", name: "SALES", type: "REVENUE", subType: "OPERATING_REVENUE", isControlAccount: true },
      { accountNumber: "4201", name: "OTHER INCOME", type: "REVENUE", subType: "NON_OPERATING_REVENUE", isControlAccount: true },
      
      { accountNumber: "5101", name: "COST OF SALES", type: "EXPENSE", subType: "COST_OF_GOODS_SOLD", isControlAccount: true },
      
      { accountNumber: "6101", name: "GENERAL EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6102", name: "ADMIN EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6103", name: "SALARIES & WAGES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6104", name: "RENT EXPENSE", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6105", name: "UTILITIES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6106", name: "BANK CHARGES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6107", name: "DEPRECIATION", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
    ];
    await prisma.ledgerAccount.createMany({ data: mainCategoriesList });
    accounts = await prisma.ledgerAccount.findMany({
      where: showInactive ? {} : { isActive: true },
      orderBy: { createdAt: 'desc' },
      include: {
        journalLines: {
          where: { journalEntry: { status: "POSTED" } }
        }
      }
    });
  }

  // Separate main categories (top-level, no parent) vs sub-ledgers.
  // We use parentId === null — NOT isControlAccount — because createLedgerAccount
  // does not set isControlAccount, so manually-created accounts would be excluded.
  const mainCategories = accounts.filter(a => a.parentId === null);
  const subCategories  = accounts.filter(a => a.parentId !== null);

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
    // Find and attach its sub-ledgers, sorted by latest created first
    const subs = subCategories.filter(sub => 
      sub.parentId === main.id || sub.accountNumber.startsWith(main.accountNumber)
    );
    subs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    groupedAccounts.push(...subs);
  }

  // Append any orphaned sub-categories at the very end just in case
  const groupedSubIds = new Set(groupedAccounts.filter(a => !a.isControlAccount).map(a => a.id));
  const orphanedSubs = subCategories.filter(a => !groupedSubIds.has(a.id));
  groupedAccounts.push(...orphanedSubs);

  // Pass top-level accounts (parentId === null) sorted by code ascending as selectable parents.
  const mainCategoriesList = accounts
    .filter(a => a.parentId === null)
    .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber, undefined, { numeric: true }));

  const clients = await prisma.client.findMany({ where: { isDeleted: false },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, email: true, phone: true, address: true, clientCode: true }
  });

  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, email: true, phone: true, address: true, supplierCode: true }
  });

  const takenCodes = new Set<string>();
  const clientShortcodes = new Map<string, string>();
  const supplierShortcodes = new Map<string, string>();

  for (const c of clients) {
    const isNumeric = c.clientCode && /^\d+$/.test(c.clientCode);
    const code = (!isNumeric && c.clientCode) ? c.clientCode : generateUniqueShortcode(c.name, takenCodes);
    takenCodes.add(code);
    clientShortcodes.set(c.id, code);
  }

  for (const s of suppliers) {
    const isNumeric = s.supplierCode && /^\d+$/.test(s.supplierCode);
    const code = (!isNumeric && s.supplierCode) ? s.supplierCode : generateUniqueShortcode(s.name, takenCodes);
    takenCodes.add(code);
    supplierShortcodes.set(s.id, code);
  }

  // First, compute raw standalone balances for ALL accounts
  let rawBalances: Record<string, number> = {};
  groupedAccounts.forEach(account => {
    const totalDebit = account.journalLines.reduce((sum, line) => sum + line.debit, 0);
    const totalCredit = account.journalLines.reduce((sum, line) => sum + line.credit, 0);
    if (account.type === "ASSET" || account.type === "EXPENSE") {
      rawBalances[account.id] = totalDebit - totalCredit;
    } else {
      rawBalances[account.id] = totalCredit - totalDebit;
    }
  });

  const dataWithBalances = groupedAccounts.map(account => {
    let balance = rawBalances[account.id];
    
    // If it's a control account, roll up its children's balances
    if (account.isControlAccount) {
      const subs = subCategories.filter(sub => 
        sub.parentId === account.id || sub.accountNumber.startsWith(account.accountNumber)
      );
      for (const sub of subs) {
        balance += rawBalances[sub.id] || 0;
      }
    }

    let crmCode: string | null = null;
    let crmType: "CLIENT" | "SUPPLIER" | null = null;
    let crmId: string | null = null;

    if (account.accountNumber.startsWith("1205") || account.accountNumber.startsWith("1200")) {
      const client = clients.find(c => c.clientCode === account.accountNumber || c.name.toLowerCase() === account.name.toLowerCase());
      if (client) {
        crmCode = clientShortcodes.get(client.id) || null;
        crmType = "CLIENT";
        crmId = client.id;
      }
    } else if (account.accountNumber.startsWith("2205") || account.accountNumber.startsWith("2100")) {
      const supplier = suppliers.find(s => s.supplierCode === account.accountNumber || s.name.toLowerCase() === account.name.toLowerCase());
      if (supplier) {
        crmCode = supplierShortcodes.get(supplier.id) || null;
        crmType = "SUPPLIER";
        crmId = supplier.id;
      }
    }

    return {
      ...account,
      balance,
      crmCode,
      crmType,
      crmId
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
          <Button asChild variant="outline" className={`h-12 border-slate-200 rounded-xl hover:bg-slate-50 transition-all shadow-sm font-bold uppercase tracking-widest text-[11px] px-6 gap-2 ${showInactive ? 'bg-slate-100 text-slate-800' : 'text-slate-500'}`}>
            <a href={`/dashboard/accounts/chart${showInactive ? '' : '?showInactive=true'}`}>
              <Eye className="h-4 w-4" /> {showInactive ? "Hide Inactive" : "Show Inactive"}
            </a>
          </Button>
          <CreateAccountDialog mainCategories={mainCategoriesList} clients={clients} suppliers={suppliers} />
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
