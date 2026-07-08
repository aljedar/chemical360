## 2026-07-08T06:19:01Z
You are teamwork_preview_worker.
Your working directory is: d:\2 0 2 6\arc system jsf\.agents\worker_sync
Your task is to implement Milestone 1: CRM & Chart of Accounts Sync.

Specifically:
1. In `src/components/accounts/create-account-dialog.tsx`:
   - Detect when the user selects a parent account that is under Debtors (starts with "1205") or Creditors (starts with "2205").
   - Show additional fields for CRM Details: Email, Phone, and Address.
   - When submitting, pass these details to `createLedgerAccount` server action.
2. In `src/app/actions/accounting.ts`:
   - Update `createLedgerAccount` to accept optional `email`, `phone`, and `address` fields.
   - If the account being created is under Debtors (starts with "1205"):
     - Automatically create a corresponding `Client` record in the database using the same `name`, generated `accountNumber` as `clientCode`, and the collected `email`, `phone`, and `address`.
   - If the account being created is under Creditors (starts with "2205"):
     - Automatically create a corresponding `Supplier` record with status "APPROVED", using the same `name`, generated `accountNumber` as `supplierCode`, and the collected `email`, `phone`, and `address`.
   - Ensure transaction safety (e.g., database transactions) so that if ledger account creation or client/supplier creation fails, both roll back.

Please verify the changes, run builds, and write a detailed handoff report to handoff.md in your working directory when done.
