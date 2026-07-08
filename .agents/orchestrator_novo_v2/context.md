# Context - NOVO CINEMAS Automated Verification

## Key Paths
- **Workspace root**: `d:\2 0 2 6\arc system jsf`
- **Orchestrator working directory**: `d:\2 0 2 6\arc system jsf\.agents\orchestrator_novo_v2\`
- **Verification script**: `d:\2 0 2 6\arc system jsf\scripts\verify-novo-cinemas-flow.ts`
- **Schema file**: `d:\2 0 2 6\arc system jsf\prisma\schema.prisma`
- **Accounting actions**: `d:\2 0 2 6\arc system jsf\src\app\actions\accounting.ts`
- **Reports actions**: `d:\2 0 2 6\arc system jsf\src\app\actions\reports.ts`

## System Environment
- **OS**: Windows
- **Shell**: PowerShell
- **Database/ORM**: Prisma

## Key Constraints
- Network: CODE_ONLY (no external URLs, no curl/wget/etc.)
- Write only to our own folder in `.agents/`
- All code changes or execution MUST be delegated to subagents
- Forensic audit is mandatory and represents a binary veto
