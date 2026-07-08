# Scope: NOVO CINEMAS Verification Flow

## Architecture
- Database access through Prisma.
- Actions under `src/app/actions/accounting.ts` and `src/app/actions/reports.ts`.
- Verification script under `scripts/verify-novo-cinemas-flow.ts`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|---|---|---|---|
| 1 | Codebase Investigation | Read schema.prisma, accounting.ts, reports.ts, and verify-novo-cinemas-flow.ts to construct target structure and dependencies. | None | DONE |
| 2 | Script Audit | Verify that verify-novo-cinemas-flow.ts covers all required phases (0-8) and check for any gaps or flaws. | M1 | DONE |
| 3 | Refine and Run | Address any compilation or execution errors, execute the script, verify that each phase prints PASS or FAIL. | M2 | IN_PROGRESS (f524a1cf-c797-4a28-bcde-8b3d629728a0) |
| 4 | Verification & Audit | Perform review of the script's execution results and run Forensic Audit. | M3 | PLANNED |
| 5 | Completion Reporting | Write handoff report and notify Sentinel parent agent. | M4 | PLANNED |
