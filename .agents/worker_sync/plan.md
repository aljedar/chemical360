# Implementation Plan - CRM & Chart of Accounts Sync

## Objective
Implement automatic sync of Debtors/Creditors ledger accounts with the Client/Supplier tables respectively, capturing CRM Details (email, phone, address) via the dialog UI, in a transaction-safe manner.

## Steps

### Step 1: Update create-account-dialog.tsx
1. Add `email`, `phone`, and `address` to the React Hook Form `formSchema` and `defaultValues`.
2. Determine if the selected parent is a CRM account (Debtors `1205` or Creditors `2205`).
3. If `isCrmAccount` is true, show the additional fields in the UI:
   - Email (input field)
   - Phone (input field)
   - Address (input field)
4. Pass these three fields to the `createLedgerAccount` server action in `onSubmit`.

### Step 2: Update createLedgerAccount in accounting.ts
1. Accept optional `email`, `phone`, and `address` fields in the `createLedgerAccount` input parameter.
2. In the body of `createLedgerAccount`, retrieve the parent account from DB (if `parentId` is provided) to know its accountNumber.
3. Compute the generated `finalAccountNumber`.
4. Run a Prisma transaction (`prisma.$transaction`) to guarantee rollback of all operations if any fails.
5. Within the transaction block:
   - Check if the ledger account already exists. If so, fail.
   - Create the `LedgerAccount` record.
   - If the parent's `accountNumber` starts with `"1205"`:
     - Create a corresponding `Client` record using the same `name`, `finalAccountNumber` as `clientCode`, and the collected `email`, `phone`, and `address`.
   - If the parent's `accountNumber` starts with `"2205"`:
     - Create a corresponding `Supplier` record with status `"APPROVED"`, using the same `name`, `finalAccountNumber` as `supplierCode`, and the collected `email`, `phone`, and `address`.
6. Run `revalidatePath` and return `{ success: true, account }`.

### Step 3: Verification
1. Compile the project via `npm run build` or `next lint`.
2. Write a verification script to simulate ledger account creation for Debtors and Creditors and check if Client/Supplier records are correctly created or rolled back.
