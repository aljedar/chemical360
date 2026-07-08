# Project Plan: Chart of Accounts & CRM Sync with Unified Transaction History

## Goal
Integrate the Chart of Accounts (COA) with the CRM (Clients and Suppliers/Vendors) so that sub-ledgers created under Debtors/Creditors automatically sync as Clients/Vendors. Ensure the automated and manual journaling flows register all transactions correctly in the client/vendor history.

## Requirements

### R1. Chart of Accounts & CRM Sync
- **Trigger**: When a user creates a new sub-ledger under the Debtors (1205) or Creditors (2205) main category.
- **Action**: Prompt the user with a modal to collect additional CRM details (Email, Phone, Address).
- **Backend Sync**: Automatically create a corresponding Client (if Debtors) or Supplier/Vendor (if Creditors) record linked to the new sub-ledger.
- **Link Mechanism**: Link by setting the Client's `clientCode` or Supplier's `supplierCode` to the new sub-ledger's `accountNumber`.

### R2. Unified Transaction History
- **Display**: All manual journal entries posted directly to a Client/Vendor's account must appear in their CRM History tab.
- **Label**: Explicitly labeled as "Manual Journal Entry" in the UI.
- **Implementation**: 
  - In `createJournalEntry` server action, if a manual journal entry has a line with a `contactId` pointing to a Client (A/R account), create a corresponding `CustomerTransaction` of type `JOURNAL` (or `MANUAL_JOURNAL`).
  - For Suppliers/Vendors, fetch manual journal entries directly from `JournalLine` where `contactId === supplier.id` and `sourceType === "MANUAL"`.
  - Update `src/app/dashboard/clients/[id]/history/page.tsx` and `src/app/dashboard/clients/[id]/page.tsx` to fetch and display manual journal entries labeled as "Manual Journal Entry".
  - Update `src/app/dashboard/suppliers/[id]/history/page.tsx` and `src/app/dashboard/suppliers/[id]/history/supplier-history-pipeline.tsx` to display manual journal entries.

### R3. Support Manual Entry Integration in Sales Flow
- **Scenario**: When an invoice is manually created (outside the Quote flow) or linked to a Job Order created outside the Quote flow (which has `clientId` but no quotation/enquiry chain).
- **Action**: Ensure the auto-journal postings and payment postings resolve the `clientId` correctly.
- **Implementation**: Update `generateInvoiceJournalEntry` in `accounting.ts` and `recordPaymentReceipt` in `payments.ts` to fallback to `invoice.jobOrder?.clientId` and `invoice.deliveryOrder?.jobOrder?.clientId`.
- **Visibility**: Ensure the manually created invoice and its resulting journal entry are successfully visible in the Client History tab.

### R4. Manual PDC & Check Clearance Tracking (Follow-up)
- **Goal**: Track manual PDCs in Client History and dynamically update their status in the pipeline upon clearance.
- **Implementation**:
  - In `createJournalEntry` server action, when a `PaymentReceipt` is created for a client/debtor, automatically create a corresponding `CustomerTransaction` record.
  - In Client History, load customer transactions including their linked `payment` records.
  - Display check status dynamically: e.g. "PDC PENDING", "PDC CLEARED", "PDC BOUNCED" based on `payment.chequeStatus`.
  - Include check details (cheque reference, due date) in the pipeline items.

### R5. Premium ERP & Dynamic UI Refinement
- **Audit**: System-wide check of manual and automatic journal paths to prevent orphaned data.
- **Form Precision**: Refine `src/components/accounts/create-journal-dialog.tsx` so `isDebtor` and `isCreditor` checks are precise (matching `"1205"` and `"2205"` sub-ledgers only), showing sub-fields only when appropriate.
- **Dynamic Invoices/Bills Selection**: Ensure the "Apply to Invoice" / "Apply to Bill" select fields dynamically filter by the selected client/supplier contact.

### R6. Global Date Formatting Standard (Follow-up)
- **Rule**: Date format should be `dd/mm/yyyy` everywhere across all views.
- **Scope**: Update date display columns in Client details, Client history, and Supplier/Vendor history pipelines to use explicit `dd/MM/yyyy` format (via `date-fns` or locale `en-GB`).

---

## Milestones & Status

| Milestone | Scope | Dependencies | Status |
|---|---|---|---|
| **M1: CRM & COA Sync Dialog** | Modify `CreateAccountDialog` to collect Email, Phone, Address for Debtors/Creditors. Update `createLedgerAccount` action to auto-create Client/Supplier. | None | `DONE` |
| **M2: Unified Transaction History** | Update `createJournalEntry` to write `CustomerTransaction` for manual entries. Update Client details page, Client history page, and Vendor history page to display manual journal entries labeled as "Manual Journal Entry". | None | `DONE` |
| **M3: Manual Sales Flow Integration** | Update `generateInvoiceJournalEntry` and `recordPaymentReceipt` to resolve `clientId` for manual invoices/sales orders. | None | `DONE` |
| **M4: Manual PDC Tracking & Clearance** | Support manual PDC transaction creation and dynamic status updates in Client History page and pipelines. | None | `DONE` |
| **M5: Premium ERP & UI Form Refinement** | Refine `CreateJournalDialog` conditions and perform system-wide audit of manual/auto entry links. | None | `DONE` |
| **M6: Global Date Formatting** | Update all modified screens (Client detail, Client history, Supplier history) to format dates as `dd/mm/yyyy`. | None | `DONE` |
| **M7: Validation & Verification** | Run the complete verification suite (`verify-erp-flow.ts`) and manual scenario tests using a worker. | M1-M6 | `IN_PROGRESS` |

---

## Verification Plan
1. Run the existing automated verification suite: `npx ts-node scripts/verify-erp-flow.ts`.
2. Write unit/integration tests or validation scripts for manual sales order flows and verify client/vendor history output.
