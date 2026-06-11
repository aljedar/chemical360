const fs = require('fs');
let content = fs.readFileSync('prisma/schema.prisma', 'utf8');

// The file has duplicated blocks. Let's split by "model EmployeeReminder"
// The first one is the legitimate end of the file before I messed it up.
const parts = content.split('model EmployeeReminder {');
if (parts.length > 1) {
  // Take everything up to the end of the first EmployeeReminder
  let validContent = parts[0] + 'model EmployeeReminder {';
  let rest = parts[1];
  let endOfModel = rest.indexOf('}');
  validContent += rest.substring(0, endOfModel + 1) + '\n\n';
  
  const append = `// ==========================================
// ACCOUNTING MODULE
// ==========================================

model LedgerAccount {
  id            String         @id @default(cuid())
  accountNumber String         @unique
  name          String
  type          String         // ASSET, LIABILITY, EQUITY, REVENUE, EXPENSE
  subType       String?        // e.g., CURRENT_ASSET, FIXED_ASSET, COST_OF_SALES
  isActive      Boolean        @default(true)
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @updatedAt
  
  journalLines  JournalLine[]
}

model JournalEntry {
  id          String        @id @default(cuid())
  date        DateTime      @default(now())
  reference   String?       // Invoice #, DO #, PO #, etc.
  description String
  status      String        @default("POSTED") // DRAFT, POSTED, VOIDED
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
  createdBy   String?       // User ID or "SYSTEM"
  
  lines       JournalLine[]
}

model JournalLine {
  id             String       @id @default(cuid())
  journalEntryId String
  accountId      String
  debit          Float        @default(0)
  credit         Float        @default(0)
  description    String?
  
  journalEntry   JournalEntry  @relation(fields: [journalEntryId], references: [id], onDelete: Cascade)
  account        LedgerAccount @relation(fields: [accountId], references: [id], onDelete: Restrict)
}

model AccountingPeriod {
  id        String   @id @default(cuid())
  name      String   // e.g., "Jan 2026", "Q1 2026", "FY 2026"
  startDate DateTime
  endDate   DateTime
  status    String   @default("OPEN") // OPEN, CLOSED
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
`;
  
  fs.writeFileSync('prisma/schema.prisma', validContent + append);
  console.log('Fixed completely');
} else {
  console.log('Could not find EmployeeReminder');
}
