## 2026-07-08T06:22:35Z
You are teamwork_preview_worker.
Your working directory is: d:\2 0 2 6\arc system jsf\.agents\worker_history_sales
Your task is to implement Milestone 2 (Unified Transaction History) and Milestone 3 (Manual Entry Integration in Sales Flow).

Here are the detailed requirements:

### Part A: Support Manual Entry Integration in Sales Flow (Milestone 3)
1. In `src/app/actions/accounting.ts`, locate `generateInvoiceJournalEntry(invoiceId: string)`.
   - Update the `clientId` resolution chain to look up `invoice.jobOrder?.clientId` and `invoice.deliveryOrder?.jobOrder?.clientId` as fallbacks if the quotation-based client chain is null.
   - This ensures manual invoices (which have no quotation/enquiry link, but have direct `clientId` on their `JobOrder` or `DeliveryOrder`) are correctly mapped to their Client sub-ledger (A/R) and create a `CustomerTransaction` record.
2. In `src/app/actions/payments.ts`, locate `recordPaymentReceipt(data)`.
   - Update the `clientId` resolution chain to also look up `invoice.jobOrder?.clientId` and `invoice.deliveryOrder?.jobOrder?.clientId` as fallbacks if the quotation-based client chain is null.

### Part B: Unified Transaction History (Milestone 2)
1. In `src/app/actions/accounting.ts`, locate `createJournalEntry(data)`.
   - Inside the transaction or after creating the `JournalEntry` (lines 419 onwards), loop through the lines.
   - If a line has a `contactId` (meaning it's linked to a client/supplier) and the account belongs to Debtors/AR (account number starts with "1205"):
     - If the `JournalEntry` `sourceType === "MANUAL"` (this is a manual journal entry), create a corresponding `CustomerTransaction` record in the database:
       ```typescript
       await prisma.customerTransaction.create({
         data: {
           clientId: l.contactId,
           type: "JOURNAL",
           reference: data.reference || `JE-${String(entry.journalNumber).padStart(4, '0')}`,
           description: l.description || data.description,
           amount: l.debit !== 0 ? l.debit : l.credit,
           journalEntryId: entry.id,
           date: data.date,
         }
       });
       ```
2. In `src/app/dashboard/clients/[id]/page.tsx` (Client details page):
   - Locate the mapping of `client.customerTransactions` to `pipelineData`.
   - If `ct.type === "JOURNAL"`, map it with `type: "MANUAL_JOURNAL"` (or map it as `"MANUAL_JOURNAL"` if we want it to be clearly labeled as "Manual Journal Entry").
   - Update `itemsSummary` to clearly label it as "Manual Journal Entry" (e.g. `description: ct.description || "Manual Journal Entry"`).
3. In `src/app/dashboard/clients/[id]/history/page.tsx` (Client history page):
   - Update the `prisma.client.findUnique` query to also include `customerTransactions: { orderBy: { date: 'desc' } }`.
   - Map these `customerTransactions` into `pipelineData` in the exact same way as the details page, supporting `type: "MANUAL_JOURNAL"` with the clear label "Manual Journal Entry".
4. In `src/app/dashboard/clients/[id]/client-history-pipeline.tsx` and `src/app/dashboard/clients/[id]/history/client-history-pipeline.tsx`:
   - Update `getTypeColor` to support `"MANUAL_JOURNAL"`, returning a distinct color (e.g. `bg-amber-50 text-amber-600` or `bg-indigo-50 text-indigo-600`).
   - In the type badge column, if `item.type === "MANUAL_JOURNAL"`, render the label `"Manual Journal Entry"` instead of `"item.type.replace("_", " ")``.
5. In `src/app/dashboard/suppliers/[id]/history/page.tsx` (Vendor history page):
   - Fetch manual journal entries for the supplier by querying `JournalLine` where `contactId === params.id`, the account starts with `"2205"` (AP), and `journalEntry.sourceType === "MANUAL"` (status "POSTED").
   - Push them to `pipelineData` as items with `isManualJournal: true`, setting `poNumber` to the journal reference/number, and `items` summary description containing "Manual Journal Entry".
6. In `src/app/dashboard/suppliers/[id]/history/supplier-history-pipeline.tsx`:
   - Support rendering a small badge labeled `"Manual Journal Entry"` next to `po.poNumber` if `po.isManualJournal` is true.

Please run the verification suite (`npx tsx scripts/verify-erp-flow.ts`) and any other checks to verify your work. Write a detailed handoff report to handoff.md in your working directory.

## 2026-07-08T06:23:23Z
**Context**: New follow-up requirement for Client History and PDC tracking.
**Content**: We have received an additional requirement from the user:
"If a manual PDC (Post Dated Check) is added to a client, it should automatically be listed in the Client History / Interaction Pipeline. Once the check is cleared, its status must auto-update in the pipeline. The history must act as a single source of truth tracking everything under the client."

Please incorporate this into your implementation:
1. In `src/app/actions/accounting.ts`, inside `createJournalEntry` where a `PaymentReceipt` is created for a client/debtor (lines 472-490):
   - Automatically create a corresponding `CustomerTransaction` record linked to the new `PaymentReceipt` and client (`debtorCredit.contactId`).
   - Ensure that for PDC/Cheques, the `PaymentReceipt` is created with `chequeStatus: "PENDING"`.
2. In `src/app/dashboard/clients/[id]/page.tsx` and `src/app/dashboard/clients/[id]/history/page.tsx`:
   - Ensure the client queries fetch `customerTransactions` including their linked `payment` records.
   - When mapping `customerTransactions` to `pipelineData`:
     - If the transaction has a linked `payment` with `paymentMode` in `"CHEQUE"` or `"PDC"`, set `type: "PDC"` and resolve its `status` dynamically based on `payment.chequeStatus` (e.g., "PDC PENDING", "PDC CLEARED", "PDC BOUNCED").
     - Set the description in `itemsSummary` to include the check details (such as Reference # and Due Date).
3. In `src/app/dashboard/clients/[id]/client-history-pipeline.tsx` and `src/app/dashboard/clients/[id]/history/client-history-pipeline.tsx`:
   - Style `"PDC"` type color in `getTypeColor` (e.g., a green/teal or yellow variant).
   - In the type badge column, if type is `"PDC"`, render the badge label as `"PDC Cheque"` or `"PDC"`.

**Action**: Please implement this new requirement as part of your current work. Let me know when you are done and verify it with the build and verification scripts.

## 2026-07-08T06:26:23Z
**Context**: Expanded premium ERP scope from parent.
**Content**: We have received further instructions from the parent to apply a premium ERP approach:
1. Holistically audit the complete core logic for BOTH automatic and manual entries across the entire system.
2. Ensure manual and automatic entries are perfectly linked together everywhere, leaving no orphaned data.
3. Make the UI reactive and precise:
   - In `src/components/accounts/create-journal-dialog.tsx` (Manual Entry Dialog), inspect how `isDebtor` and `isCreditor` are determined. Currently, they are defined too broadly:
     - `const isDebtor = acc?.accountNumber.startsWith("1") || acc?.accountNumber.startsWith("4");`
     - `const isCreditor = acc?.accountNumber.startsWith("2") || acc?.accountNumber.startsWith("5") || acc?.accountNumber.startsWith("6");`
     This makes the client/supplier sub-fields display for almost all asset/revenue/liability/expense accounts.
     Please refine this logic so that:
     - `isDebtor` is true only when the account number starts with `"1205"` (Debtors sub-accounts).
     - `isCreditor` is true only when the account number starts with `"2205"` (Creditors/AP sub-accounts).
   - Verify that when selecting a Client/Supplier in the manual journal form line, the "Apply to Invoice" / "Apply to Bill" dropdown is populated reactively with only that contact's unpaid invoices/bills. Ensure that when the form is submitted, these fields (`contactId`, `invoiceId`, `billId`) are correctly passed to `createJournalEntry` and stored in the database.
4. Verify that there are no orphaned customer transaction records, and run the automated test suite `scripts/verify-erp-flow.ts` to ensure everything works flawlessly.

**Action**: Please incorporate these checks and UI refinements into your implementation, and document them in your handoff report.

## 2026-07-08T06:27:30Z
**Context**: New global date formatting requirement.
**Content**: The user has added another global requirement for the project:
"The date format should be dd/mm/yyyy everywhere."

Please ensure that all date formatting in any files you are modifying (or have already modified) strictly adheres to this standard:
- In `client-history-pipeline.tsx` (Client details pipeline): format dates as `dd/MM/yyyy` (e.g., using `new Date(item.date).toLocaleDateString('en-GB')` or `format(new Date(item.date), 'dd/MM/yyyy')`).
- In `supplier-history-pipeline.tsx` (Supplier history pipeline): change date formatting from `MMM d, yyyy` to `dd/MM/yyyy` (e.g., `format(new Date(po.date), 'dd/MM/yyyy')`).
- In `src/app/dashboard/clients/[id]/page.tsx` and `src/app/dashboard/clients/[id]/history/page.tsx` or any detail views: make sure any displayed dates (like registration stamp or document dates) are formatted as `dd/MM/yyyy`.

**Action**: Please implement this date formatting standard along with the other tasks and confirm once ready.
