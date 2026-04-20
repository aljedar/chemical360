# JAF ARC CRM - PHASE-1 Restoration Guide

This backup contains all the essential source code, configurations, and database schemas required to restore the JAF ARC CRM to its current state.

## Backup Contents
- `src/`: Core logic and UI components.
- `prisma/`: Database schema and migration logic.
- `public/`: Assets and fonts.
- `.env`: Critical environment variables and secrets.
- `package.json`: Dependency manifest.
- All configuration files (`next.config.mjs`, `tailwind.config.ts`, etc.).

## Restoration Steps

1. **Environment Setup**:
   - Install Node.js (v18 or later).
   - Ensure you have access to the PostgreSQL database specified in the `.env` file.

2. **File Restoration**:
   - Extract the contents of this archive into a new directory.
   - Verify that the `.env` file is present in the root.

3. **Dependency Installation**:
   - Run `npm install` to download all necessary libraries.

4. **Database Client Generation**:
   - Run `npx prisma generate` to rebuild the TypeSafe database client.

5. **Start Application**:
   - Run `npm run dev` to start the development server.
   - Run `npm run build` and `npm run start` for production mode.

## Critical Notes
- **Secrets**: This backup includes sensitive database URLs. DO NOT share this folder publicly.
- **Node Modules**: The `node_modules` folder was intentionally excluded to keep the backup lightweight. It will be recreated during the `npm install` step.

---
*Backup Generated on 2026-04-16 - Restoration Point "PHASE-1"*
