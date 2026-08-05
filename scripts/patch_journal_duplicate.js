const fs = require('fs');

// 1. Patch CreateJournalDialog.tsx
const dialogFile = 'src/components/accounts/create-journal-dialog.tsx';
let dialogContent = fs.readFileSync(dialogFile, 'utf8');

// Add isDuplicate prop to signature
dialogContent = dialogContent.replace(
  `initialData,\n  triggerButton,`,
  `initialData,\n  isDuplicate = false,\n  triggerButton,`
);

dialogContent = dialogContent.replace(
  `initialData?: any,\n  triggerButton?: React.ReactNode,`,
  `initialData?: any,\n  isDuplicate?: boolean,\n  triggerButton?: React.ReactNode,`
);

// Update useEffect date reset logic for duplicate mode
dialogContent = dialogContent.replace(
  `date: safeFormatDate(initialData.date),`,
  `date: isDuplicate ? safeFormatDate(new Date()) : safeFormatDate(initialData.date),`
);
dialogContent = dialogContent.replace(
  `reference: initialData.reference || "",`,
  `reference: isDuplicate ? "" : (initialData.reference || ""),`
);

// Update onSubmit logic so isDuplicate forces createJournalEntry
dialogContent = dialogContent.replace(
  `if (initialData?.id) {`,
  `if (initialData?.id && !isDuplicate) {`
);

// Update success toast
dialogContent = dialogContent.replace(
  `toast.success(initialData?.id ? "Journal Entry updated successfully" : "Journal Entry posted successfully")`,
  `toast.success(initialData?.id && !isDuplicate ? "Journal Entry updated successfully" : isDuplicate ? "Journal Entry duplicated & posted successfully" : "Journal Entry posted successfully")`
);

// Update Header Title for duplicate mode
dialogContent = dialogContent.replace(
  `<h2 className="text-xl font-black text-white tracking-tight">{initialData ? "Edit Journal Entry" : "Manual Journal Entry"}</h2>`,
  `<h2 className="text-xl font-black text-white tracking-tight">{isDuplicate ? "Duplicate Journal Entry" : initialData ? "Edit Journal Entry" : "Manual Journal Entry"}</h2>`
);
dialogContent = dialogContent.replace(
  `<p className="text-xs font-bold text-[#17686F]-100 mt-0.5 opacity-80">{initialData ? "Modify existing ledger transaction lines" : "Record double-entry ledger transactions directly into the general ledger"}</p>`,
  `<p className="text-xs font-bold text-[#17686F]-100 mt-0.5 opacity-80">{isDuplicate ? "Create a new journal entry using an existing entry as a template" : initialData ? "Modify existing ledger transaction lines" : "Record double-entry ledger transactions directly into the general ledger"}</p>`
);

fs.writeFileSync(dialogFile, dialogContent, 'utf8');
console.log('✓ Successfully patched CreateJournalDialog.tsx');


// 2. Patch columns.tsx
const columnsFile = 'src/app/dashboard/accounts/journals/columns.tsx';
let columnsContent = fs.readFileSync(columnsFile, 'utf8');

// Import Copy icon from lucide-react
if (!columnsContent.includes('Copy')) {
  columnsContent = columnsContent.replace(
    'import { FileText, AlignLeft, Calendar, Hash, Tag, Activity, Trash2, Loader2, RotateCcw, Edit2 } from "lucide-react"',
    'import { FileText, AlignLeft, Calendar, Hash, Tag, Activity, Trash2, Loader2, RotateCcw, Edit2, Copy } from "lucide-react"'
  );
}

// Add Duplicate button inside JournalActions
const searchAction = `<div className="flex items-center justify-end gap-2">`;
const replaceAction = `<div className="flex items-center justify-end gap-2">
      <CreateJournalDialog 
        accounts={options.accounts}
        clients={options.clients}
        suppliers={options.suppliers}
        invoices={options.invoices}
        bills={options.bills}
        initialData={initialData}
        isDuplicate={true}
        triggerButton={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Duplicate Entry"
            className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Copy className="h-4 w-4" />
          </Button>
        }
      />`;

columnsContent = columnsContent.replace(searchAction, replaceAction);
fs.writeFileSync(columnsFile, columnsContent, 'utf8');
console.log('✓ Successfully patched columns.tsx');
