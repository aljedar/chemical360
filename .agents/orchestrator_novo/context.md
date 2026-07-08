# Context Analysis: Novo Cinemas Accounting and Reports

## Target Files
- `prisma/schema.prisma`
- `src/app/actions/accounting.ts`
- `src/app/actions/reports.ts`

## Key Entities & Roles Analyzed
- **Client (Debtor)**: Linked to ledger accounts starting with `1205`. Registered automatically when a corresponding Debtors ledger account is created.
- **Vendor (Supplier / Creditor)**: Linked to ledger accounts starting with `2205`. Registered automatically when a corresponding Creditors ledger account is created.
- **Automated Journal Entries**:
  - Invoices (Sales): 5-line entry (DR AR, CR Sales, CR VAT Output, DR COGS, CR Inv Relief).
  - Bills (Purchases): 3-line entry (DR Inventory, DR VAT Input placeholder 1203, CR AP).
  - Payments: 2-line entries (DR Bank/Cash, CR AR for receipts; DR AP, CR Bank/Cash for payments).
- **Manual Journal Entries**:
  - Validated by `validateJournalLines`. Must balance (DR = CR) and have non-zero amounts.
  - Deleting posted entries is forbidden; reversals create a mirror entry with swapping debits/credits.
  - When referencing `1205x` (AR) with `contactId` under `createJournalEntry`, a `CustomerTransaction` of type `"JOURNAL"` is automatically created.
- **Reports**:
  - Trial Balance: Aggregates debits/credits of posted journals.
  - P&L: Filters by revenue/expense and splits COGS vs. operating expenses.
  - VAT Return: Computes Output VAT using `2909` (VAT Payable) and Input VAT using `1203` (VAT Receivable placeholder).
  - Aging: Buckets unpaid invoices based on due dates.

## Setup for Novo Cinemas Test
- A Debtors ledger account under a Debtors parent (like `1205`) with name `"AUTOTEST-NOVO-CINEMAS"` will create the client.
- A Creditors ledger account under a Creditors parent (like `2205`) with name `"AUTOTEST-NOVO-CINEMAS"` will create the vendor.
- Both Client and Vendor records will be updated to set `trn: "1234567890"` and names with `AUTOTEST-NOVO-` prefix if necessary.
- We will verify that:
  - There is no foreign key or model relation between Client and Supplier (Vendor) models in the database schema.
  - They share the same TRN, but AR and AP balances are tracked and reported separately.
  - Auto-invoice creates DR AR 21000, CR Sales 20000, CR VAT 1000, DR COGS 12000, CR Inv 12000.
  - Bill creates DR Inv 6000, DR VAT 300, CR AP 6300.
  - Payments and manual journals verify balances and history entries.
