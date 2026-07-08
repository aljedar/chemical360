# Plan - NOVO CINEMAS Automated Verification

This plan details the steps required to complete the verification of the Novo Cinemas automated and manual journal entry flow.

## Steps

### Step 1: Initialize metadata
- [x] Create plan.md, progress.md, context.md, and ORIGINAL_REQUEST.md
- [x] Create BRIEFING.md and schedule heartbeat cron

### Step 2: Codebase Investigation (Read & Analyze)
- [ ] Read `prisma/schema.prisma` to check Client/Vendor relationship and fields
- [ ] Read `src/app/actions/accounting.ts` and `src/app/actions/reports.ts`
- [ ] Read `scripts/verify-novo-cinemas-flow.ts` to check if it implements all Phase 0-8 verification logic

### Step 3: Auditing existing test script
- [ ] Run the test script or dry run it to see current execution errors (or compile errors)
- [ ] Analyze failures and identify missing/incorrect logic in the script or accounting/reporting actions

### Step 4: Refine & Run (Work Phase)
- [ ] Correct any script or code errors to ensure they pass Phase 0-8 checks
- [ ] Execute script to guarantee all phases (0 to 8) print PASS or FAIL accurately
- [ ] Check netting rules: ensure AR and AP balances are not incorrectly netted, and aging reports separate them

### Step 5: Verification (Review & Audit Phase)
- [ ] Verify test results and confirm layout compliance
- [ ] Invoke Forensic Auditor to check for implementation integrity and ensure there is no hardcoding/facade logic

### Step 6: Reporting
- [ ] Write final handoff and report results back to the Sentinel agent
