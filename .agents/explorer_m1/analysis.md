# Milestone 1 Exploration: Novo Cinemas Verification - Analysis

This report documents the exploration and analysis of the general ledger, accounting entries, client/vendor relationships, and reporting systems in the ARC System JSF codebase.

---

## 1. Overview & File Mapping

The accounting, invoicing, billing, and reporting system is built on a PostgreSQL database using Prisma ORM. Server actions define the business logic for creating financial records and compiling reports.

| File Path | Description |
|---|---|
| `prisma/schema.prisma` | Defines the database schema, including clients, suppliers, invoices, bills, payments, journal entries, and lines. |
| `src/app/actions/accounting.ts` | Server actions for managing ledger accounts, auto-generating invoice/inventory journal entries, creating manual journals, and reversing/deleting journals. |
| `src/app/actions/reports.ts` | Server actions for calculating Trial Balance, P&L, Balance Sheet, VAT Return, AR Aging, and Ledger sub-ledgers. |
| `src/app/actions/client.ts` | Server actions for client registry management (CRUD) and unique client code generation. |
| `src/app/actions/supplier.ts` | Server actions for supplier candidate registration, status updates, approval, and audit trails. |
| `src/app/actions/invoice.ts` | Server actions for creating tax, proforma, and manual invoices, updating statuses, and triggering auto-journals. |
| `src/app/actions/vendor.ts` | Server actions for creating vendor bills, registering vendor payments, and generating bill journals. |
| `src/app/actions/payments.ts` | Server actions for registering customer payment receipts and generating the double-entries. |

---

## 2. Schema Analysis

### Client & Supplier Models
The `Client` and `Supplier` (Vendor) models capture basic profile details, codes, contact info, and TRN numbers.

```prisma
model Client {
  id         String    @id @default(cuid())
  name       String
  email      String?   @unique
  phone      String?
  createdAt  DateTime  @default(now())
  category   String?
  clientCode String?   @unique
  country    String?
  website    String?
  trn        String?
  address    String?
  contacts   Contact[]
  enquiries  Enquiry[]
  jobOrders  JobOrder[]
  customerTransactions CustomerTransaction[]
}

model Supplier {
  id               String          @id @default(cuid())
  name             String
  email            String?         @unique
  leadTimeDays     Int             @default(0)
  createdAt        DateTime        @default(now())
  auditReferenceNo String?
  category         String?
  class            String?
  country          String?
  address          String?
  phone            String?
  scopeOfWork      String?
  status           String          @default("PENDING_APPROVAL")
  supplierCode     String?         @unique
  tags             String?
  updatedAt        DateTime        @default(now()) @updatedAt
  website          String?
  trn              String?
  purchaseOrders   PurchaseOrder[]
  auditLogs        SupplierAudit[]
  vendorBills      VendorBill[]
}
```

### General Ledger & Journal Models
Ledger accounts represent the Chart of Accounts. Double-entry transactions are stored as `JournalEntry` and `JournalLine` records.

```prisma
model LedgerAccount {
  id            String         @id @default(cuid())
  accountNumber String         @unique
  name          String
  type          String         // ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  subType       String?        // e.g., CURRENT_ASSET, FIXED_ASSET, COST_OF_SALES
  isActive      Boolean        @default(true)
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  
  isControlAccount Boolean     @default(false)
  parentId         String?
  
  parent        LedgerAccount?  @relation("AccountHierarchy", fields: [parentId], references: [id])
  children      LedgerAccount[] @relation("AccountHierarchy")

  journalLines    JournalLine[]
  paymentReceipts PaymentReceipt[]
  vendorPayments  VendorPayment[]
  vendorBills     VendorBill[]
}

model JournalEntry {
  id            String        @id @default(cuid())
  journalNumber Int           @default(autoincrement()) @unique
  date          DateTime      @default(now())
  reference     String?       // Invoice #, DO #, PO #, etc.
  description   String
  status        String        @default("POSTED") // DRAFT, POSTED, VOIDED
  sourceType    String        @default("MANUAL") // MANUAL, INVOICE, BILL, PAYMENT
  sourceId      String?       // The ID of the source document
  reversalOf    String?       // ID of the original entry this reversal belongs to
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  createdBy     String?       // User ID or "SYSTEM"
  
  lines           JournalLine[]
  paymentReceipt  PaymentReceipt?
  vendorPayment   VendorPayment?
  vendorBill      VendorBill?
  customerTransactions CustomerTransaction[]
}

model JournalLine {
  id             String       @id @default(cuid())
  journalEntryId String
  accountId      String
  contactId      String?      // Optional link to Client/Supplier for A/R and A/P
  invoiceId      String?
  billId         String?
  debit          Float        @default(0)
  credit         Float        @default(0)
  description    String?
  isReconciled   Boolean      @default(false)
  
  journalEntry   JournalEntry  @relation(fields: [journalEntryId], references: [id], onDelete: Cascade)
  account        LedgerAccount @relation(fields: [accountId], references: [id], onDelete: Restrict)
  invoice        Invoice?      @relation(fields: [invoiceId], references: [id], onDelete: SetNull)
  bill           VendorBill?   @relation(fields: [billId], references: [id], onDelete: SetNull)
}
```

### Documents & Payments Models
Sales Invoices, Vendor Bills, Payment Receipts, and Vendor Payments are tracked as follows:

```prisma
model Invoice {
  id              String         @id @default(cuid())
  invoiceNumber   String         @unique
  type            InvoiceType    @default(TAX)
  revision        Int            @default(0)
  jobOrderId      String?
  quotationId     String?
  deliveryOrderId String?
  amount          Float
  vatAmount       Float          @default(0.0)
  amountPaid      Float          @default(0.0)
  status          String         @default("DRAFT")
  issuedAt        DateTime       @default(now())
  dueDate         DateTime?
  paymentTerms    String?
  deliveryTerms   String?
  bankDetails     String?
  remarks         String?
  
  clientName      String?
  clientTrn       String?
  clientAddress   String?
  clientEmail     String?
  clientPhone     String?
  lpoNumber       String?

  authorizedByName      String?
  authorizedBySignature String?

  jobOrder        JobOrder?      @relation(fields: [jobOrderId], references: [id], onDelete: Cascade)
  quotation       Quotation?     @relation(fields: [quotationId], references: [id])
  deliveryOrder   DeliveryOrder? @relation(fields: [deliveryOrderId], references: [id])
  items           InvoiceItem[]
  payments        PaymentReceipt[]
  journalLines    JournalLine[]
  customerTransactions CustomerTransaction[]
}

model VendorBill {
  id              String         @id @default(cuid())
  billNumber      String         @unique
  vendorName      String
  date            DateTime       @default(now())
  dueDate         DateTime?
  amount          Float
  vatAmount       Float          @default(0.0)
  amountPaid      Float          @default(0.0)
  status          String         @default("DRAFT")
  notes           String?

  supplierId      String?
  supplier        Supplier?      @relation(fields: [supplierId], references: [id], onDelete: SetNull)

  items           VendorBillItem[]
  payments        VendorPayment[]

  accountId       String?
  account         LedgerAccount? @relation(fields: [accountId], references: [id])

  journalEntryId  String?        @unique
  journalEntry    JournalEntry?  @relation(fields: [journalEntryId], references: [id])

  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  journalLines    JournalLine[]
}

model PaymentReceipt {
  id              String         @id @default(cuid())
  receiptNumber   String         @unique
  date            DateTime       @default(now())
  amount          Float
  reference       String?  
  paymentMode     String         @default("BANK_TRANSFER")
  notes           String?
  dueDate         DateTime?      // For cheques
  chequeStatus    String?        // PENDING, CLEARED, BOUNCED
  
  invoiceId       String?
  invoice         Invoice?       @relation(fields: [invoiceId], references: [id])
  
  accountId       String?
  account         LedgerAccount? @relation(fields: [accountId], references: [id])

  journalEntryId  String?        @unique
  journalEntry    JournalEntry?  @relation(fields: [journalEntryId], references: [id])

  createdAt            DateTime               @default(now())
  updatedAt            DateTime               @updatedAt
  customerTransactions CustomerTransaction[]
}

model VendorPayment {
  id              String         @id @default(cuid())
  paymentNumber   String         @unique
  date            DateTime       @default(now())
  amount          Float
  reference       String?  
  paymentMode     String         @default("BANK_TRANSFER")
  notes           String?
  dueDate         DateTime?      // For cheques
  chequeStatus    String?        // PENDING, CLEARED, BOUNCED

  billId          String?
  bill            VendorBill?    @relation(fields: [billId], references: [id])

  accountId       String?
  account         LedgerAccount? @relation(fields: [accountId], references: [id])

  journalEntryId  String?        @unique
  journalEntry    JournalEntry?  @relation(fields: [journalEntryId], references: [id])

  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
}
```

### Customer Transaction Log
`CustomerTransaction` provides a flattened audit log of invoices, payments, credit notes, and journals for clients:

```prisma
model CustomerTransaction {
  id             String   @id @default(cuid())
  clientId       String
  date           DateTime @default(now())
  type           String   // INVOICE | PAYMENT | CREDIT_NOTE | JOURNAL
  reference      String?
  description    String?
  amount         Float
  runningBalance Float?
  invoiceId      String?
  paymentId      String?
  journalEntryId String?
  createdAt      DateTime @default(now())
  client         Client          @relation(fields: [clientId], references: [id], onDelete: Cascade)
  invoice        Invoice?        @relation(fields: [invoiceId], references: [id], onDelete: SetNull)
  payment        PaymentReceipt? @relation(fields: [paymentId], references: [id], onDelete: SetNull)
  journalEntry   JournalEntry?   @relation(fields: [journalEntryId], references: [id], onDelete: SetNull)
}
```

---

## 3. Accounting Actions Analysis

### 3.1 Creating Clients & Vendors
There are two mechanisms for registering clients and suppliers (vendors):

1. **Direct Registry Action** (in `client.ts` and `supplier.ts`):
   - `createClient(formData)` inserts a new Client with a generated 3-character company code.
   - `createSupplierCandidate(data)` creates a Supplier with status `PENDING_APPROVAL` and registers a `REGISTRATION` audit log.
2. **Chart of Accounts Registry Hook** (in `accounting.ts`):
   - Under `createLedgerAccount(data)`, if an account code starts with `"1205"`, a corresponding `Client` is created. If it starts with `"2205"`, an `"APPROVED"` `Supplier` is created.
   ```typescript
   if (finalNum.startsWith("1205")) {
     await tx.client.create({
       data: {
         name: data.name,
         clientCode: finalNum,
         email: data.email || null,
         phone: data.phone || null,
         address: data.address || null
       }
     });
   }
   if (finalNum.startsWith("2205")) {
     await tx.supplier.create({
       data: {
         name: data.name,
         supplierCode: finalNum,
         status: "APPROVED",
         email: data.email || null,
         phone: data.phone || null,
         address: data.address || null
       }
     });
   }
   ```

### 3.2 Creating Invoices & Bills
1. **Sales Invoices**: Created via `createInvoice(jobOrderId)` or `createTaxInvoiceFromDO(...)` (in `invoice.ts`). When status is moved to `"SENT"`, the auto-journal generation is fired:
   - **Action**: `generateInvoiceJournalEntry(invoiceId: string)` in `accounting.ts`.
   - **Double-Entry Structure (5-Line Post)**:
     - **DR** Accounts Receivable (AR Group `1205x`) — full amount (subtotal + VAT).
     - **CR** Sales Revenue (Sales Group `4101x`) — subtotal.
     - **CR** VAT Payable (`29090001`) — VAT Amount.
     - **DR** Cost of Goods Sold (COGS Group `5101x`) — computed COGS (`itemMaster.totalCost * quantity`).
     - **CR** Inventory Relief (Inventory Group `1250x`) — computed COGS.
   - **Audit Trace**: Adds a `CustomerTransaction` record of type `"INVOICE"` linked to the client.
2. **Vendor Bills**: Created via `createVendorBill(...)` (in `vendor.ts`). Fires the auto-journal generation:
   - **Action**: `generateVendorBillJournalEntry(billId: string)` in `accounting.ts`.
   - **Double-Entry Structure (3-Line Post)**:
     - **DR** Inventory Account (`1250x`) — subtotal.
     - **DR** VAT Receivable (`1203x` placeholder) — VAT Amount.
     - **CR** Accounts Payable (AP Group `2205x`) — full amount (subtotal + VAT).
   - **Reconciliation**: Links `journalEntryId` back to the `VendorBill`.

### 3.3 Recording Payments (Partial and Full)
1. **Customer Payments**: Recorded via `recordPaymentReceipt(...)` (in `payments.ts`).
   - **Double-Entry**:
     - **DR** Selected bank/cash ledger account (`accountId`) — payment amount.
     - **CR** Accounts Receivable (`arAccount.id`) — payment amount.
   - **Status Reconciler**: Updates the invoice's `amountPaid` and advances the status to `"PAID"` if the outstanding balance is cleared, or `"PARTIAL"`.
   - **Payment Record**: Creates a `PaymentReceipt` record linked to the `Invoice` and bank ledger.
   - **Customer Log**: Creates a `CustomerTransaction` of type `"PAYMENT"`.
2. **Vendor Payments**: Recorded via `recordVendorPayment(...)` (in `vendor.ts`).
   - **Double-Entry**:
     - **DR** Accounts Payable (`apAccount.id`) — payment amount.
     - **CR** Selected bank/cash ledger account (`accountId`) — payment amount.
   - **Status Reconciler**: Updates the bill's `amountPaid` and advances the status to `"PAID"` or `"PARTIAL"`.
   - **Payment Record**: Creates a `VendorPayment` record linked to the `VendorBill` and bank ledger.

### 3.4 Creating Manual Journal Entries (Write-offs, Credit Notes, etc.)
- **Action**: `createJournalEntry(data: { date, reference, description, lines })` (in `accounting.ts`).
- **Validations**:
  - Checks if the journal date falls within a closed `AccountingPeriod` (throws an error if closed).
  - Validates lines balance using `validateJournalLines(lines)`.
- **GL Adjustments**: Inserts the `JournalEntry` and `JournalLine`s.
- **Client subledger links**: If a manual entry lines reference `contactId` and post to AR (`1205x`), a corresponding `CustomerTransaction` of type `"JOURNAL"` is generated (surfacing the adjustment/write-off in customer history). Note that this auto-generation of `CustomerTransaction` is implemented within the `createJournalEntry` server action logic. Direct database writes (e.g., calling `prisma.journalEntry.create` directly in seed scripts or tests) bypass this action code and do not auto-create the `CustomerTransaction`, which matches the observation in check `8.9` of the test suite.
- **Payment & Invoice/Bill Matching**:
  - If a journal line credits an `invoiceId`, it increases `invoice.amountPaid` and updates status to `"PAID"` or `"PARTIAL"`.
  - If a journal line debits a `billId`, it increases `bill.amountPaid` and updates status to `"PAID"` or `"PARTIAL"`.
- **Automatic PDC Document Generation**:
  - If a bank debit line is found containing cheque reference or cheque date, it automatically inserts a `PaymentReceipt` with mode `"CHEQUE"` and `chequeStatus: "PENDING"`, and inserts a `CustomerTransaction` of type `"PAYMENT"`.
  - If a bank credit line is found containing cheque reference or cheque date, it automatically inserts a `VendorPayment` with mode `"CHEQUE"`.

### 3.5 Reversing/Voiding/Deleting Journals & Documents
1. **Reversing Journals**:
   - **Action**: `reverseJournalEntry(originalId, reversalDate, reason)` in `accounting.ts`.
   - **Accounting Reversal**: Creates a new journal with swapped debit and credit values. Links it via `reversalOf` to the original. Updates the original journal status to `"VOIDED"`.
   - **Source Document Sync**: If the journal was generated from an `INVOICE` or `BILL`, the source document status is set to `"VOIDED"` and its `amountPaid` is reset to `0`.
2. **Deleting Journals**:
   - **Action**: `deleteJournalEntry(id)` in `accounting.ts`.
   - **Restriction**: If the journal is already `"POSTED"`, it rejects deletion (throws `"Posted entries cannot be modified"`). It must be reversed instead.
   - **Draft Deletion**: If the journal is not posted, it reverts the payment credits from the referenced invoices/bills, deletes the linked `PaymentReceipt` or `VendorPayment` records, and removes the journal and its lines.

---

## 4. Reports Action Analysis

The reporting endpoints inside `reports.ts` aggregate posted journal entries to construct live financial statements.

### 4.1 Trial Balance
- **Action**: `getTrialBalance(asOfDateRaw?: Date | string)`
- **Inputs**: Optional `asOfDateRaw` (date or string).
- **Return Type**: `Promise<AccountBalance[]>`
- **Logic**:
  - Parses `asOfDate` (UTC end of day).
  - Fetches all ledger accounts.
  - Queries all `POSTED` journal entries up to `asOfDate`.
  - Groups and sums `journalLine` values by `accountId` for those entry IDs.
  - Computes `netBalance`:
    - For `ASSET` and `EXPENSE`: `debit - credit`.
    - For `LIABILITY`, `EQUITY`, `REVENUE`: `credit - debit`.
  - Filters out accounts with zero debits and credits.

### 4.2 Profit & Loss (P&L)
- **Action**: `getProfitAndLoss(startDateRaw?: Date | string, endDateRaw?: Date | string)`
- **Inputs**: Optional `startDateRaw`, `endDateRaw`.
- **Return Type**:
  ```typescript
  Promise<{
    incomeAccounts: AccountBalance[];
    expenseAccounts: AccountBalance[];
    cogs: AccountBalance[];
    operatingExpenses: AccountBalance[];
    totalIncome: number;
    totalCogs: number;
    grossProfit: number;
    totalOperatingExpenses: number;
    netProfit: number;
    revenues: AccountBalance[];     // Legacy alias
    totalRevenue: number;           // Legacy alias
  }>
  ```
- **Logic**:
  - Resolves date range.
  - Fetches accounts where `type` is in `["INCOME", "REVENUE", "EXPENSE"]`.
  - Queries `POSTED` journal entries in the date range.
  - Sums lines grouped by `accountId`.
  - Computes `netBalance`:
    - `REVENUE` / `INCOME`: `credit - debit`.
    - `EXPENSE`: `debit - credit`.
  - Separates `cogs` (`subType === "COGS"`) and `operatingExpenses` (`subType !== "COGS"`).
  - Computes gross profit and net profit.

### 4.3 VAT Return
- **Action**: `getVatReturn(startDateRaw: Date | string, endDateRaw: Date | string)`
- **Inputs**: Required `startDateRaw`, `endDateRaw`.
- **Return Type**:
  ```typescript
  Promise<{
    period: { startDate: Date, endDate: Date };
    outputVat: number;
    inputVat: number;
    netVatDue: number;
  }>
  ```
- **Logic**:
  - Output VAT is derived by querying all accounts with number starting with `"2909"` (VAT Payable group). Output VAT = `credit - debit` for matching posted lines.
  - Input VAT is derived by querying all accounts with number starting with `"1203"` (VAT Receivable placeholder group). Input VAT = `debit - credit` for matching posted lines.
  - Returns the totals and `netVatDue = outputVat - inputVat`.

### 4.4 AR Aging Report
- **Action**: `getArAgingReport()`
- **Inputs**: None.
- **Return Type**:
  ```typescript
  Promise<{
    details: {
      invoiceNumber: string;
      clientName: string;
      issuedAt: Date;
      dueDate: Date | null;
      amount: number;
      amountPaid: number;
      balance: number;
      daysOutstanding: number;
      bucket: "Current (0-30)" | "Overdue 31-60" | "Overdue 61-90" | "Overdue 90+";
    }[];
    summary: Record<string, number>;
  }>
  ```
- **Logic**:
  - Fetches all invoices where status is not `"DRAFT"` or `"PAID"`.
  - Filters out invoices that are fully paid (`amountPaid >= amount - 0.01`).
  - Resolves client names from direct fields or relations.
  - Compares `today` to the invoice `dueDate` (falling back to `issuedAt`) to compute `daysOutstanding`.
  - Group balances into buckets: `0-30`, `31-60`, `61-90`, and `90+`. Sums balances per bucket.

---

## 5. Customer & Vendor Transaction Histories

Transaction histories are fetched using two distinct strategies:

### 5.1 Customer (Client) History
Fetched in `src/app/dashboard/clients/[id]/history/page.tsx`:
- Queries `client` by ID, including `enquiries` (and their `quotations` & items), `jobOrders` (and their items & `invoices`), and `customerTransactions` (with their `payment` details).
- All records are transformed into a unified pipeline structure (`pipelineData`) containing the date, document type, reference number, status, item descriptions, and totals.
- `customerTransactions` are categorized into:
  - `"MANUAL_JOURNAL"` (where `ct.type === "JOURNAL"`).
  - `"PDC"` (where a payment receipt is present and mode is cheque/PDC, showing the check status: `PDC CLEARED`, `PDC BOUNCED`, `PDC PENDING`).
  - `"ACCOUNTING_TX"` (default for other ledger adjustments).
- The pipeline is sorted descending by date.

### 5.2 Vendor (Supplier) History
Fetched in `src/app/dashboard/suppliers/[id]/history/page.tsx`:
- Queries `supplier` by ID, including `purchaseOrders` (and their items).
- Queries `journalLine` directly in a separate query to fetch manual journal entries:
  - Match `contactId` equal to the supplier's ID.
  - Match accounts starting with `"2205"` (Accounts Payable sub-ledger).
  - Match journal entries where `sourceType` is `"MANUAL"` and `status` is `"POSTED"`.
- Transforms POs and manual journals into a unified list of objects with fields like `poNumber`, `date`, `status`, `totalAmount`, and `isManualJournal`.
- The list is sorted descending by date.
