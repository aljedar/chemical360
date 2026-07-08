# Handoff Report: Accounting, Reporting, and Novo Cinemas Flow Audit

## 1. Observation
We conducted a line-by-line audit of the database schema, accounting actions, reporting systems, and the Novo Cinemas verification script. Below are the exact file paths, line numbers, and findings observed:

### A. Database Schema (`prisma/schema.prisma`)
- **Separate Client and Supplier Models**:
  - The `Client` (customer) model (lines 69-85) and the `Supplier` (vendor) model (lines 253-276) are defined separately. There is no schema-level relationship or foreign key link between them. Both models contain an optional `trn` (Tax Registration Number) string field (line 79 and line 271).
  - The `JournalLine` model (lines 822-838) contains a `contactId` string field (`contactId String? // Optional link to Client/Supplier for A/R and A/P` on line 826), but lacks a schema-level foreign key `@relation` to either the `Client` or `Supplier` models.
  - The `CustomerTransaction` model (lines 939-957) relates only to the `Client` model (line 952), with no equivalent `SupplierTransaction` or `VendorTransaction` model in the schema.

### B. Accounting Actions (`src/app/actions/accounting.ts`, `src/app/actions/payments.ts`, `src/app/actions/vendor.ts`)
- **Auto-Account Synchronization Side Effects**:
  - In `accounting.ts` (`createLedgerAccount`, lines 69-92), if the account number starts with `"1205"`, it automatically creates a `Client` record with `clientCode` set to the account number. If it starts with `"2205"`, it automatically creates a `Supplier` record with `supplierCode` set to the account number.
- **Control Account Bypassing**:
  - In `accounting.ts` (`generateInvoiceJournalEntry`, lines 244-247), the system looks up the AR account by selecting the first child account under `"1205"` sorted ascending:
    ```typescript
    const arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
    ```
  - In `payments.ts` (`recordPaymentReceipt`, lines 67-69), the system looks up the AR account by matching the name containing "Receivable":
    ```typescript
    const arAccount = await prisma.ledgerAccount.findFirst({
      where: { name: { contains: "Receivable", mode: "insensitive" }, isActive: true }
    });
    ```
  - Similarly, `generateVendorBillJournalEntry` (lines 707-710) looks up the first child under `"2205"` ascending, and `recordVendorPayment` (lines 108-110) searches for a ledger account containing the name "Accounts Payable".
  - This results in all auto-journals and payments posting to generic control accounts (e.g. `12050001` or `22050001`), completely bypassing any specific client or supplier ledger accounts created during account synchronization.
- **Vague Fallback Mapping Vulnerabilities**:
  - In `accounting.ts` (`generateInvoiceJournalEntry`, lines 341 and 349), if `cogsAcc` is missing, it debits `arAcc` (Accounts Receivable). If `inventoryAcc` is missing, it credits `salesAcc` (Sales Revenue).
  - In `accounting.ts` (`generateVendorBillJournalEntry`, line 756), if `vatReceivableAcc` is missing, it debits `inventoryAcc` (Inventory).
- **Manual Reversal Desynchronization Bug**:
  - In `accounting.ts` (`reverseJournalEntry`, lines 847-857), the source document `amountPaid` and `status` are only updated if `original.sourceType` is `"INVOICE"` or `"BILL"`.
  - If the original entry is `"MANUAL"` (e.g., a manual write-off or credit note posted via `createJournalEntry` that linked to `invoiceId`/`billId` and updated `amountPaid`), `reverseJournalEntry` does **not** revert the document's `amountPaid` or status. The ledger is reversed, but the invoice/bill document remains paid.

### C. Report Actions (`src/app/actions/reports.ts`)
- **Aggregated Reports**:
  - `getTrialBalance`, `getProfitAndLoss`, and `getBalanceSheet` are purely account-level and do not partition metrics by customer/vendor contact.
- **VAT Return Prefix Conflict**:
  - `getVatReturn` (line 515) maps Input VAT to accounts starting with `"1203"`. However, as stated in the comment on line 512, `"1203x"` is the "PDC Received group", leading to an accounting conflict between post-dated cheques and VAT Input.
- **No AP Aging Report**:
  - `getArAgingReport` is implemented, but there is no corresponding `getApAgingReport` or vendor aging report.

### D. Verification Script (`scripts/verify-novo-cinemas-flow.ts`)
- **Direct Script Execution Failure**:
  - Running `npx tsx scripts/verify-novo-cinemas-flow.ts` failed at Phase 3 & 4 with the message:
    `Phase 3 & 4 Result: FAIL - Expected AR balance 5500, got -500`
- **Verification Bug (AR Balance Check)**:
  - In lines 563-566, the script checks the net AR balance on `clientAccount.id` (the client-specific account). This account only contains the credit of 500 from the manual write-off. The invoice debit (21000) and payment credit (15000) were posted to the generic control account `12050001`, leaving `clientAccount.id` with a balance of `-500` instead of `5500`.
- **Return Type Error on `recordVendorPayment`**:
  - In line 492, the script attempts to read `payment.id` and `payment.paymentNumber`. However, `recordVendorPayment` returns `{ success: true, payment: paymentRecord }`, so these fields print as `undefined`.
- **Duplicate Client History Entries**:
  - In lines 837-842, the script pushes invoices (from `jobOrders -> invoices`) and invoice transactions (from `customerTransactions`) to `clientPipeline`, causing invoices to show up twice in the history.
- **Missing Supplier History Entries**:
  - In lines 871-881, the script pushes `purchaseOrders` and manual journals to the supplier history, but entirely omits `vendorBills` and `vendorPayments`.
- **Incomplete Cross-Contamination Check**:
  - In line 902, the cross-contamination check checks for `"PO"` or `"VPAY"` in the client history, but misses `"BILL"` or `"BILL_JOURNAL"`.

---

## 2. Logic Chain
1. **Observation**: `generateInvoiceJournalEntry` and `recordPaymentReceipt` use generic/first-child lookups under `"1205"` or matching the name "Receivable" rather than using the client's custom synchronized ledger account.
2. **Observation**: The verification script queries the net AR balance for `clientAccount.id` (the specific ledger account, e.g. `12050006`) rather than summing lines linked via `contactId: client.id` across the ledger.
3. **Logic**: The auto-journal and payment transactions are posted to the generic Debtors account (`12050001`), whereas the manual write-off is posted to the specific client account (`12050006`).
4. **Conclusion**: This mismatch leaves the specific client account with only the write-off transaction (`-500` balance), causing the verification script's assertion of `5500` on that specific account to fail.
5. **Logic**: Because `reverseJournalEntry` only checks if `sourceType` is `"INVOICE"` or `"BILL"` when reverting source documents, reversing a manual write-off or manual receipt bypasses the source document reversion, leaving the invoice/bill document's `amountPaid` out of sync with the ledger.

---

## 3. Caveats
- We did not investigate the UI pages directly; we only analyzed the server action files and database schema.
- We assume that `seed-coa.ts` or a similar script has already seeded the base accounts (such as `1205`, `2205`, `29090001`, `1250`, etc.) in the database, which is required for the script to pass Phase 0.

---

## 4. Conclusion
The codebase features a structural discrepancy between the custom client/vendor ledger accounts (which are automatically created via `createLedgerAccount` side-effects) and the posting actions (which ignore them in favor of generic control accounts). 

Furthermore, the verification script `verify-novo-cinemas-flow.ts` fails to compile/assert correct balances because:
1. It queries the specific client/vendor accounts instead of summing all lines with `contactId`.
2. It incorrectly unpacks the result of `recordVendorPayment`.
3. It has duplicate history entries and omits bills/payments from the supplier timeline.

---

## 5. Verification Method
To independently verify these findings, run the following command in PowerShell:
```powershell
npx tsx scripts/verify-novo-cinemas-flow.ts
```
**Expected Failure**:
The script will exit with code 1 and output:
`Phase 3 & 4 Result: FAIL - Expected AR balance 5500, got -500`

### Recommendations to Fix the Verification Script:
1. **Destructure Vendor Payment**:
   In `scripts/verify-novo-cinemas-flow.ts` line 484, change:
   ```typescript
   const payment = await recordVendorPayment(...);
   ```
   to:
   ```typescript
   const { payment } = await recordVendorPayment(...);
   ```
2. **Update AR/AP Balance Queries**:
   In lines 563-566 and lines 614-617, instead of querying by `accountId: clientAccount.id` / `vendorAccount.id`, query by `contactId`:
   ```typescript
   const arLines = await prisma.journalLine.findMany({
     where: { contactId: client.id, journalEntry: { status: "POSTED" } }
   });
   ```
   and
   ```typescript
   const apLines = await prisma.journalLine.findMany({
     where: { contactId: supplier.id, journalEntry: { status: "POSTED" } }
   });
   ```
