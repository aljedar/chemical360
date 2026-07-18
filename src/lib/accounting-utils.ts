/**
 * src/lib/accounting-utils.ts
 * ─────────────────────────────────────────────────────────────────────────────
 * Pure accounting utility functions — no DB calls, no Next.js dependencies.
 * Intentionally NOT a "use server" file so functions can be synchronous and
 * can also be imported from client components for pre-validation.
 */

/**
 * Shared journal-line validator called by ALL posting paths:
 *   createJournalEntry(), generateInvoiceJournalEntry(), generateVendorBillJournalEntry()
 *
 * Rules:
 *  1. No line may have both debit=0 AND credit=0 (empty line).
 *  2. Sum of debits must equal sum of credits (balanced entry).
 */
export function validateJournalLines(lines: Array<{ debit: number; credit: number }>) {
  const emptyLine = lines.find(l => l.debit === 0 && l.credit === 0);
  if (emptyLine) throw new Error("Empty lines not allowed");

  const negativeLine = lines.find(l => l.debit < 0 || l.credit < 0);
  if (negativeLine) throw new Error("Negative ledger amounts are strictly forbidden");

  const totalDebit  = lines.reduce((sum, l) => sum + l.debit,  0);
  const totalCredit = lines.reduce((sum, l) => sum + l.credit, 0);

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error("Journal is not balanced");
  }
}
