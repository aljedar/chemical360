# Original User Request

## Initial Request — 2026-07-08T06:16:38Z

# Teamwork Project Prompt — Draft

> Status: Launched
> Goal: Craft prompt → get user approval → delegate to teamwork_preview

Integrate the Chart of Accounts with the CRM so that sub-ledgers created under Debtors/Creditors automatically sync as Clients/Vendors. Ensure the automated journaling flow from Quotations through Invoices correctly registers all manual and automated transactions in the client's history.

Working directory: d:\2 0 2 6\arc system jsf
Integrity mode: demo

## Requirements

### R1. Chart of Accounts & CRM Sync
When a user creates a new sub-ledger under the Debtors (e.g. 1205) or Creditors main category, the system must prompt the user with a modal to collect additional CRM details (Email, Phone, Address). It must automatically create a corresponding Client/Vendor record linked to the new sub-ledger.

### R2. Unified Transaction History
All manual journal entries posted directly to a Client/Vendor's account must appear in their CRM History tab. These must be clearly labeled as "Manual Journal Entry" alongside their description.

### R3. Support Manual Entry Integration in Sales Flow
While the fully automated flow works, the system must properly handle manual entries mid-flow. If a user manually creates a document (e.g., manually adding a Tax Invoice or Sales Order outside the Quote flow), the system must ensure all necessary data is linked to the correct Client sub-ledger and that the final Auto Journal postings still execute flawlessly.

## Acceptance Criteria

### CRM Sync
- [ ] Creating a sub-ledger under a Debtors account successfully opens a modal for CRM details.
- [ ] Saving the modal creates both a Chart of Accounts entry and a CRM Client entry, linked together in the database.

### Unified History
- [ ] Posting a manual journal entry to the Client's sub-ledger successfully displays that entry on the Client History UI tab.
- [ ] Manual entries are explicitly labeled as "Manual Journal Entry" in the UI.

### Manual Flow Integration
- [ ] Manually creating a Tax Invoice for a Client automatically posts the correct journal entry to their sub-ledger, just like the automated flow.
- [ ] The manually created invoice and its resulting journal entry are successfully visible in the Client History tab.

## Follow-up — 2026-07-08T06:22:48Z

If a manual PDC (Post Dated Check) is added to a client, it should automatically be listed in the Client History / Interaction Pipeline. Once the check is cleared, its status must auto-update in the pipeline. The history must act as a single source of truth tracking everything under the client: quotes, invoices, job orders, payments, check details, cleared details, pending amounts, etc. Please check the logic for this.

## Follow-up — 2026-07-08T06:25:44Z

The user has expanded the scope and expectations:
1. Holistically audit the complete core logic for BOTH automatic and manual entries across the entire system.
2. Ensure manual and automatic entries are perfectly linked together everywhere, leaving no orphaned data.
3. Make the UI reactive: when adding a manual journal (or any manual entry), the rest of the relevant fields should dynamically pop up or adjust based on the selected fields (e.g., dynamic forms based on context).

## Follow-up — 2026-07-08T06:27:12Z

The user has added another global requirement for this project: "The date format should be dd/mm/yyyy everywhere."

## Follow-up — 2026-07-08T07:03:12Z

Run a complete automated verification script using ONE entity (NOVO CINEMAS) that acts as BOTH a customer (debtor) and a vendor (creditor). Prove manual and auto journal entries are truly interconnected and coexist without leaking into each other.

Working directory: d:\2 0 2 6\arc system jsf

## Requirements

### R1. Entity Setup and Auto Entries (Debtor & Creditor)
Create NOVO CINEMAS as both a client and vendor with TRN 1234567890 under the prefix "AUTOTEST-NOVO-". Run the automated flow to create a sales invoice and partial payment on the client side, and a vendor bill and full payment on the vendor side.

### R2. Manual Entries & Corrections (Mixed Flow)
Post manual journal entries that directly reference the AR and AP accounts for NOVO CINEMAS (simulating a write-off and a credit note). Post a manual correction referencing an auto-generated invoice.

### R3. Net Position, Reversals, and Reporting
Verify that AR and AP balances are not incorrectly netted unless explicit contra-netting exists. Reverse the auto and manual entries and ensure proper cascading. Check that reports (Trial Balance, P&L, VAT Return, Aging) and the unified Client/Vendor histories accurately reflect the full chronological timeline without cross-contamination.

### R4. Automated Script Implementation
Read `prisma/schema.prisma`, `src/app/actions/accounting.ts`, and `src/app/actions/reports.ts`. Then create and run a single test script: `scripts/verify-novo-cinemas-flow.ts`. The script must test all 8 phases requested by the user in sequence and print PASS or FAIL for each check.

## Acceptance Criteria

### Phase 0, 1 & 2: Entity Setup & Auto Entries
- [ ] Client and Vendor "AUTOTEST-NOVO-CINEMAS" created sharing exact TRN 1234567890. Script prints whether schema has explicit link.
- [ ] Invoice: Journal balanced, DR AR 21000, CR Sales 20000, CR VAT 1000, DR COGS 12000, CR Inv 12000.
- [ ] Partial Payment: AR balance = 6,000 open. Invoice status PARTIALLY_PAID.
- [ ] Bill: Journal balanced, DR Inv 6000, DR VAT 300, CR AP 6300. AP balance = 0 after payment.

### Phase 3 & 4: Manual Entries
- [ ] Manual write-off (DR Bad Debt 500 / CR AR 500) posts and reduces AR balance to 5,500.
- [ ] Manual credit note (DR AP 200 / CR Purchase Returns 200) posts and reduces AP balance to -200.
- [ ] Manual correction referencing auto invoice posts and balances.
- [ ] Script prints whether manual write-offs auto-surface in CustomerTransaction history.

### Phase 5 & 6: Net Position & Reversals
- [ ] AR balance = 5,500 and AP balance = -200 reported independently (not netted). Aging reports separate them.
- [ ] Reversing invoice, bill, and manual entries flip statuses to VOIDED and create REV- journals in the same sequence.
- [ ] Attempting to delete a POSTED entry throws "Posted entries cannot be modified".

### Phase 7 & 8: Reports & History
- [ ] Trial Balance balances. P&L and VAT Return reflect the activity.
- [ ] Client and Vendor transaction histories show correct chronological timelines with zero cross-contamination.
