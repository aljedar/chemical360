# BRIEFING — 2026-07-08T11:22:07+04:00

## Mission
Investigate database schema links, accounting actions, reporting logic, and audit verify-novo-cinemas-flow.ts.

## 🔒 My Identity
- Archetype: Teamwork explorer
- Roles: Read-only investigator, analyzer, report writer
- Working directory: d:\2 0 2 6\arc system jsf\.agents\teamwork_preview_explorer_investigate\
- Original parent: 32fff34b-b521-42b9-ae4a-1ca34c7a2db2
- Milestone: Verification flow audit and accounting/reporting logic investigation

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Code-only network mode
- Write only to our own folder: d:\2 0 2 6\arc system jsf\.agents\teamwork_preview_explorer_investigate\

## Current Parent
- Conversation ID: 32fff34b-b521-42b9-ae4a-1ca34c7a2db2
- Updated: 2026-07-08T11:22:07+04:00

## Investigation State
- **Explored paths**:
  - `prisma/schema.prisma`
  - `src/app/actions/accounting.ts`
  - `src/app/actions/reports.ts`
  - `scripts/verify-novo-cinemas-flow.ts`
- **Key findings**:
  - Client and Supplier models are separate with no schema-level relationship (foreign keys) connecting them. They both have an optional `trn` (Tax Registration Number) field.
  - `JournalLine` has a string `contactId` representing a link to Client/Supplier for A/R and A/P, but has no Prisma-level relation pointing to either `Client` or `Supplier` models.
  - Accounts Receivable/Payable use `LedgerAccount` with type ASSET/LIABILITY and subType CURRENT_ASSET/CURRENT_LIABILITY (or similar), and can act as control accounts via `isControlAccount`.
  - In `accounting.ts`, `createLedgerAccount` has side-effects: accounts starting with `"1205"` auto-create a `Client` (using the account number as `clientCode`), and accounts starting with `"2205"` auto-create a `Supplier` (using the account number as `supplierCode`).
  - Auto-journal generation:
    - `generateInvoiceJournalEntry`: Creates 5 lines (AR debit, Sales credit, VAT Payable credit, COGS debit, Inventory relief credit) for "TAX" invoices. Has fallbacks if COGS or Inventory accounts are missing (debiting AR or crediting Sales respectively).
    - `generateVendorBillJournalEntry`: Creates 3 lines (Inventory debit, VAT Input debit, AP credit) for bills. Has fallback if VAT Receivable account is missing (debits Inventory).
  - Manual journal entries (`createJournalEntry`):
    - Validates closed accounting periods.
    - Updates amount paid and status on invoices (if invoiceId and credit) or bills (if billId and debit).
    - Auto-detects cheque/bank details to create `PaymentReceipt` or `VendorPayment` records.
  - Posted entries are immutable: `deleteJournalEntry` throws an error if status is `"POSTED"`. Instead, `reverseJournalEntry` creates a reversing entry (swapping DR/CR), voids the original, and voids the source invoice/bill.
  - Reports in `reports.ts`:
    - `getTrialBalance`, `getProfitAndLoss`, `getBalanceSheet` are purely account-level (aggregated based on `LedgerAccount`). They do not partition metrics by customer/vendor directly (though customers/vendors have their own individual accounts like `1205xxxx`/`2205xxxx` which are listed individually).
    - `getVatReturn`: Uses accountNumber prefix matching to query Output VAT (`"2909"` prefix) and Input VAT (`"1203"` prefix). Note: using `"1203"` (PDC Received group) for Input VAT is a legacy fallback / incorrect mapping in production systems.
    - `getArAgingReport` (Accounts Receivable Aging): Resolves outstanding invoice balances and groups them by age (0-30, 31-60, 61-90, 90+ days) relative to due date/issued date. It correctly walks the client relation path to resolve the client name.
    - **Missing Report**: There is no Accounts Payable (AP) Aging report for suppliers/vendors in `reports.ts`.
  - Audit of `verify-novo-cinemas-flow.ts`:
    - The script failed at Phase 3 because it queries the net AR balance on the specific account `clientAccount.id` (which only contains the credit of 500 from the manual write-off) rather than querying across the ledger using `contactId: client.id`.
    - It has an unpacking bug for `recordVendorPayment` (printing `undefined` for payment details).
    - It contains duplicates in client timeline history and omits bills/payments from supplier timeline history.
- **Unexplored areas**: None. Audit and investigation are complete.
 
## Key Decisions Made
- Completed full audit and documented findings in handoff.md.

## Artifact Index
- d:\2 0 2 6\arc system jsf\.agents\teamwork_preview_explorer_investigate\ORIGINAL_REQUEST.md — Original request details
- d:\2 0 2 6\arc system jsf\.agents\teamwork_preview_explorer_investigate\progress.md — Liveness heartbeat tracker
- d:\2 0 2 6\arc system jsf\.agents\teamwork_preview_explorer_investigate\handoff.md — Final handoff report
