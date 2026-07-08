const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function run() {
  const diffs = await prisma.$queryRaw`
    SELECT 
      SUM(debit) as total_debit,
      SUM(credit) as total_credit,
      SUM(debit) - SUM(credit) as difference
    FROM "JournalLine" jl
    JOIN "JournalEntry" je ON jl."journalEntryId" = je.id
    WHERE je.status = 'POSTED'
  `;
  console.log('Overall Diff:', diffs);

  const brokenEntries = await prisma.$queryRaw`
    SELECT 
      je.id,
      je."journalNumber",
      je."sourceType",
      je."reference",
      SUM(jl.debit) as total_dr,
      SUM(jl.credit) as total_cr,
      SUM(jl.debit) - SUM(jl.credit) as diff
    FROM "JournalEntry" je
    JOIN "JournalLine" jl ON jl."journalEntryId" = je.id
    WHERE je.status = 'POSTED'
    GROUP BY je.id, je."journalNumber", je."sourceType", je."reference"
    HAVING ABS(SUM(jl.debit) - SUM(jl.credit)) > 0.01
    ORDER BY diff DESC
  `;
  console.log('Broken Entries:', brokenEntries);
}
run();
