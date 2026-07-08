# Execution Plan: Novo Cinemas Flow Verification

## Objectives
1. Read code files to understand database schema, accounting actions, and reporting logic.
2. Formulate the verification script flow to implement the 8 requested phases of testing.
3. Write the automated verification script in `scripts/verify-novo-cinemas-flow.ts`.
4. Execute the script to run all 8 phases, printing PASS/FAIL for each check.
5. Perform reviews, challenger check, and integrity audit.
6. Verify and output results.

## Steps
### Step 1: Codebase Analysis
- Dispatch Explorer subagent to read `prisma/schema.prisma`, `src/app/actions/accounting.ts`, and `src/app/actions/reports.ts`.
- Identify database tables, function signatures for invoice creation, bill creation, payment posting, manual journal entries, reversal logic, and report generation (Trial Balance, P&L, VAT Return, Aging).
- Create `context.md` with findings.

### Step 2: Implementation of the Verification Script
- Design verification script `scripts/verify-novo-cinemas-flow.ts` that implements:
  - Phase 0: Setup. Clear any prior test entries with prefix "AUTOTEST-NOVO-". Create Client and Vendor for "AUTOTEST-NOVO-CINEMAS" with TRN 1234567890. Check if schema links them.
  - Phase 1: Create sales invoice (DR AR 21000, CR Sales 20000, CR VAT 1000, DR COGS 12000, CR Inv 12000). Create vendor bill (DR Inv 6000, DR VAT 300, CR AP 6300).
  - Phase 2: Make partial payment on sales invoice (15000), leaving 6000 open. Mark status PARTIALLY_PAID. Make full payment on vendor bill, leaving 0 open.
  - Phase 3: Post manual entries (write-off of 500 DR Bad Debt / CR AR 500, and credit note DR AP 200 / CR Purchase Returns 200). Confirm write-off reduces AR to 5500, credit note reduces AP to -200.
  - Phase 4: Manual correction referencing auto invoice. Print if write-off shows in CustomerTransaction history.
  - Phase 5: Check net position (no incorrect netting unless contra-netting exists). AR 5500, AP -200 reported independently.
  - Phase 6: Reverse invoice, bill, and manual entries. Flip status to VOIDED, create REV- journals in sequence. Verify deleting a POSTED entry throws an error.
  - Phase 7: Financial reports (Trial Balance, P&L, VAT Return, Aging) reflect activity.
  - Phase 8: History (Client and Vendor transaction histories show correct timelines, no cross-contamination).
- Dispatch Worker subagent to write `scripts/verify-novo-cinemas-flow.ts`.

### Step 3: Script Execution and Verification
- Dispatch Worker to run the script and record its console output.
- Check script execution status and logs.
- Address any failure.

### Step 4: Review, Challenge & Audit
- Dispatch Reviewer to review code correctness, robustness, and compliance.
- Dispatch Challenger to run additional checks/stress tests if needed.
- Dispatch Forensic Auditor to verify integrity and check for cheating.

### Step 5: Wrap-up & Reporting
- Synthesize subagent reports.
- Deliver findings to the Sentinel.
