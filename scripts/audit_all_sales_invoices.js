const { PrismaClient } = require('@prisma/client')
const prisma = new PrismaClient()

async function auditAllSalesInvoices() {
  console.log('--- Deep Auditing ALL Sales Invoices and AR Journal Lines ---')

  const invoices = await prisma.invoice.findMany({
    include: {
      jobOrder: { include: { client: true, quotation: { include: { enquiry: { include: { client: true } } } } } },
      journalLines: { include: { journalEntry: true, account: true } }
    }
  })

  console.log(`Auditing ${invoices.length} total Invoices in database:`)

  let misattributedCount = 0

  for (const inv of invoices) {
    const clientName = inv.clientName || inv.jobOrder?.client?.name || inv.jobOrder?.quotation?.enquiry?.client?.name || 'UNKNOWN'
    if (!inv.journalLines || inv.journalLines.length === 0) {
      console.log(`⚠️ Invoice ${inv.invoiceNumber} (${clientName}) HAS NO journal lines!`)
      continue
    }

    const drLine = inv.journalLines.find(l => l.debit > 0 && l.account?.accountNumber.startsWith('1205'))
    if (!drLine) {
      console.log(`⚠️ Invoice ${inv.invoiceNumber} (${clientName}) HAS NO AR debit line!`)
      continue
    }

    const accountName = drLine.account?.name || 'UNKNOWN'
    const isMatching = accountName.toLowerCase().includes(clientName.toLowerCase()) || clientName.toLowerCase().includes(accountName.toLowerCase())

    if (!isMatching) {
      misattributedCount++
      console.log(`❌ MISATTRIBUTION DETECTED [Invoice #${inv.invoiceNumber}]: Client Name="${clientName}" | Posted AR Account=[${drLine.account?.accountNumber}] ${accountName} | Debit Amount=${drLine.debit}`)
    } else {
      console.log(`✅ OK [Invoice #${inv.invoiceNumber}]: Client Name="${clientName}" | Posted AR Account=[${drLine.account?.accountNumber}] ${accountName} | Debit Amount=${drLine.debit}`)
    }
  }

  console.log(`\nTotal Misattributed Invoices found: ${misattributedCount}`)
}

auditAllSalesInvoices().finally(() => prisma.$disconnect())
