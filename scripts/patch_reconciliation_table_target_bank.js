const fs = require('fs');

// 1. Update src/app/dashboard/accounts/banking/[accountId]/page.tsx
const pagePath = 'src/app/dashboard/accounts/banking/[accountId]/page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8').replace(/\r\n/g, '\n');

const oldPageRender = `<ReconciliationClient accountId={account.id} initialUnreconciled={unreconciled} initialReconciled={reconciled} />`;
const newPageRender = `  const allBankAccounts = await prisma.ledgerAccount.findMany({
    where: {
      isActive: true,
      isControlAccount: false,
      OR: [
        { subType: { in: ["BANK", "CASH"] } },
        { accountNumber: "1201" }
      ]
    },
    select: { id: true, name: true, accountNumber: true }
  });

  return (
    <div className="space-y-6 py-4 px-10">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/accounts/banking">
          <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl hover:bg-slate-100">
            <ArrowLeft className="h-5 w-5 text-slate-500" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Bank Reconciliation"
          title={account.name}
          description={\`Match system journal entries against your bank statement for \${account.accountNumber}.\`}
          icon={Landmark}
        />
      </div>

      <ReconciliationClient 
        accountId={account.id} 
        initialUnreconciled={unreconciled} 
        initialReconciled={reconciled} 
        allBankAccounts={allBankAccounts}
      />
    </div>
  )`;

if (pageContent.includes(oldPageRender)) {
  const oldReturn = pageContent.substring(pageContent.indexOf('return ('));
  pageContent = pageContent.replace(oldReturn, newPageRender + '\n}');
  fs.writeFileSync(pagePath, pageContent, 'utf8');
  console.log('✓ Updated page.tsx to fetch and pass allBankAccounts');
}

// 2. Update src/app/dashboard/accounts/banking/[accountId]/reconciliation-client.tsx
const clientPath = 'src/app/dashboard/accounts/banking/[accountId]/reconciliation-client.tsx';
let clientContent = fs.readFileSync(clientPath, 'utf8').replace(/\r\n/g, '\n');

if (!clientContent.includes('Select, SelectContent, SelectItem')) {
  clientContent = `import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"\n` + clientContent;
}

// Update props definition
const oldProps = `export function ReconciliationClient({ 
  accountId, 
  initialUnreconciled, 
  initialReconciled 
}: { 
  accountId: string, 
  initialUnreconciled: JournalLineWithEntry[],
  initialReconciled: JournalLineWithEntry[]
}) {`;

const newProps = `export function ReconciliationClient({ 
  accountId, 
  initialUnreconciled, 
  initialReconciled,
  allBankAccounts = []
}: { 
  accountId: string, 
  initialUnreconciled: JournalLineWithEntry[],
  initialReconciled: JournalLineWithEntry[],
  allBankAccounts?: { id: string; name: string; accountNumber: string }[]
}) {
  const [targetBanks, setTargetBanks] = React.useState<Record<string, string>>({})`;

if (clientContent.includes(oldProps)) {
  clientContent = clientContent.replace(oldProps, newProps);
}

// Update Table Header to add Target Bank column
const oldHeader = `<TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Description</TableHead>
                <TableHead className="text-right font-black text-emerald-600 uppercase tracking-widest text-[10px]">In (Debit)</TableHead>`;

const newHeader = `<TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Description</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Target Bank / Account</TableHead>
                <TableHead className="text-right font-black text-emerald-600 uppercase tracking-widest text-[10px]">In (Debit)</TableHead>`;

if (clientContent.includes(oldHeader)) {
  clientContent = clientContent.replace(oldHeader, newHeader);
}

// Update Table Cell to render Select dropdown in each row
const oldRowEnd = `                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-emerald-600">`;

const newRowEnd = `                      )}
                    </TableCell>
                    <TableCell onClick={e => e.stopPropagation()}>
                      <Select 
                        value={targetBanks[row.id] || accountId} 
                        onValueChange={(val) => setTargetBanks(prev => ({ ...prev, [row.id]: val }))}
                      >
                        <SelectTrigger className="h-8 w-44 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-900 shadow-sm focus:ring-1 focus:ring-[#17686F]">
                          <SelectValue placeholder="Select Bank Account..." />
                        </SelectTrigger>
                        <SelectContent>
                          {allBankAccounts.map((b) => (
                            <SelectItem key={b.id} value={b.id} className="text-[11px] font-bold">
                              {b.name} ({b.accountNumber})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right font-mono font-bold text-emerald-600">`;

if (clientContent.includes(oldRowEnd)) {
  clientContent = clientContent.replace(oldRowEnd, newRowEnd);
}

// Update colSpan for empty row message from 6 to 7
clientContent = clientContent.replaceAll('colSpan={6}', 'colSpan={7}');

fs.writeFileSync(clientPath, clientContent, 'utf8');
console.log('✓ Successfully added Target Bank dropdown column to reconciliation-client.tsx');
