## 2026-07-08T07:20:14Z
Implement and run the automated verification script `scripts/verify-novo-cinemas-flow.ts`.
Working directory: d:\2 0 2 6\arc system jsf\.agents\worker_novo_2\

Your task is:
1. Implement a complete automated verification script in `scripts/verify-novo-cinemas-flow.ts`.
2. The script must intercept `next/cache` and `next/navigation` using a Module.prototype.require hook at the very top of the script.
3. The script must use `PrismaClient` and import server actions from:
   - `src/app/actions/accounting.ts`
   - `src/app/actions/invoice.ts`
   - `src/app/actions/payments.ts`
   - `src/app/actions/vendor.ts`
   - `src/app/actions/reports.ts`
4. The script must test the 8 phases requested by the user in sequence and assert correctness. Print "PASS" or "FAIL" for each check. The phases are:
   - Phase 0: Setup and Entity Sync. Clean up existing data with prefix "AUTOTEST-NOVO-". Resolve parent accounts for `1205` (Debtors) and `2205` (Creditors). Call `createLedgerAccount` to create the Client and the Vendor under parent accounts named "AUTOTEST-NOVO-CINEMAS". Set their `trn` to `"1234567890"`. Check client/vendor model structure in schema for any explicit foreign key links between Client and Supplier. Print whether they are linked.
   - Phase 1: Sales Invoice & Vendor Bill Auto-Journals.
     - Create an Enquiry, Quotation (status APPROVED), JobOrder, ItemMaster (totalCost = 600), JobOrderItem (sellingPrice = 1000, quantity = 20).
     - Call `createManualInvoice` with status `"ISSUED"` (so it triggers the auto-journal), amount 21000 (subtotal 20000 + VAT 1000), vatAmount 1000.
     - Verify the 5-line journal entry: DR AR 21000, CR Sales 20000, CR VAT 1000, DR COGS 12000, CR Inventory 12000. Check it balances.
     - Create a Vendor Bill directly via `prisma.vendorBill.create` (specifying `supplierId` linked to the vendor) with amount 6300, vatAmount 300, billNumber "AUTOTEST-BILL-NOVO-01". Call `generateVendorBillJournalEntry` on it.
     - Verify the 3-line journal entry: DR Inventory 6000, DR VAT Input placeholder (1203) 300, CR AP 6300. Check it balances.
   - Phase 2: Partial & Full Payments.
     - Customer Partial Payment: Call `recordPaymentReceipt` with invoiceId, amount 15000, bank account ID. Verify invoice status becomes `"PARTIAL"`, AR open balance = 6000.
     - Vendor Full Payment: Call `recordVendorPayment` with billId, amount 6300, bank account ID. Verify bill status becomes `"PAID"`, AP open balance = 0.
   - Phase 3 & 4: Manual Entries.
     - Create a Bad Debt expense account (e.g. "52010001").
     - Post a manual write-off: DR Bad Debt 500 / CR AR 500 (with `contactId: client.id`). Verify AR balance is reduced to 5500.
     - Create a Purchase Returns account (e.g. "51010002").
     - Post a manual credit note: DR AP 200 (with `contactId: supplier.id`) / CR Purchase Returns 200. Verify AP balance is reduced to -200.
     - Post a manual correction referencing the auto-invoice (e.g. DR Sales 100 / CR VAT Output 100, passing `invoiceId: invoice.id`). Verify it posts and balances.
     - Query and print whether the manual write-off auto-surfaced in CustomerTransaction.
   - Phase 5: Net Position.
     - Verify AR balance (5500) and AP balance (-200) are reported independently and not netted. Verify that `getArAgingReport` reports AR balance separately.
   - Phase 6: Reversals & Deletion Lock.
     - Reverse the invoice journal, bill journal, and manual entries using `reverseJournalEntry`. Verify their status changes to "VOIDED", and reversed journals are created with "REV-" prefix.
     - Try to delete one of the posted journals via `deleteJournalEntry`. Verify it throws "Posted entries cannot be modified".
   - Phase 7: Reports.
     - Call `getTrialBalance()`, `getProfitAndLoss()`, and `getVatReturn()`. Verify they run and output correctly.
   - Phase 8: History & Chronology.
     - Retrieve Client history using the customer history page query logic (Client, Enquiry, JobOrder, CustomerTransaction).
     - Retrieve Vendor history using the supplier history page query logic (Supplier, PO, AP JournalLines).
     - Verify that client history and vendor history are chronologically ordered and have zero cross-contamination.
5. Save the script as `scripts/verify-novo-cinemas-flow.ts`.
6. Run the script using `npx tsx scripts/verify-novo-cinemas-flow.ts` and verify that all checks pass. Include the output of the script execution in your handoff report.
7. Perform the verification, write your handoff.md, and message me when finished.
