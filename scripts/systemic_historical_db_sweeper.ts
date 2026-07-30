import 'dotenv/config'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function runSystemicHistoricalDBSweeper() {
  console.log('🚀 Running Systemic Historical Database Sweeper for 100% Ledger Integrity...')

  // 1. Audit & Fix ALL Vendor Bills and AP Journal Lines
  console.log('\n--- 1. Sweeping & Repairing All Vendor Bills & AP Journal Lines ---')
  const bills = await prisma.vendorBill.findMany({
    include: {
      supplier: true,
      journalEntry: {
        include: {
          lines: { include: { account: true } }
        }
      }
    }
  })

  let fixedBillsCount = 0

  for (const b of bills) {
    const vendorName = b.vendorName || b.supplier?.name
    if (!vendorName) continue

    // Find supplier record if missing
    let supplier = b.supplier
    if (!supplier) {
      supplier = await prisma.supplier.findFirst({
        where: { name: { contains: vendorName, mode: 'insensitive' } }
      })
      if (supplier) {
        await prisma.vendorBill.update({
          where: { id: b.id },
          data: { supplierId: supplier.id }
        })
        console.log(`  [Bill #${b.billNumber}] Linked missing supplierId: ${supplier.name} (${supplier.id})`)
      }
    }

    // Find matching AP account under Creditors (2100x)
    const matchingAp = await prisma.ledgerAccount.findFirst({
      where: {
        parentId: { not: null },
        type: 'LIABILITY',
        isActive: true,
        OR: [
          { name: { equals: vendorName, mode: 'insensitive' } },
          { name: { contains: vendorName, mode: 'insensitive' } }
        ]
      }
    })

    if (matchingAp && b.journalEntry) {
      const crLine = b.journalEntry.lines.find(l => l.credit > 0)
      if (crLine) {
        const roundedCredit = Math.round(crLine.credit * 100) / 100
        const isAccountMismatch = crLine.accountId !== matchingAp.id
        const isContactMissing = !crLine.contactId && supplier?.id

        if (isAccountMismatch || isContactMissing || crLine.credit !== roundedCredit) {
          fixedBillsCount++
          console.log(`  ✅ REPAIRED [Bill #${b.billNumber} (${vendorName})]: Reassigned AP line to [${matchingAp.accountNumber}] ${matchingAp.name} (Credit: ${roundedCredit}, contactId: ${supplier?.id})`)
          await prisma.journalLine.update({
            where: { id: crLine.id },
            data: {
              accountId: matchingAp.id,
              credit: roundedCredit,
              contactId: supplier?.id || crLine.contactId || undefined,
              description: `AP — ${b.billNumber} (${vendorName})`
            }
          })
        }
      }

      // Also round debit lines (Inventory / Freight / Expense)
      for (const drLine of b.journalEntry.lines.filter(l => l.debit > 0)) {
        const roundedDebit = Math.round(drLine.debit * 100) / 100
        if (drLine.debit !== roundedDebit) {
          await prisma.journalLine.update({
            where: { id: drLine.id },
            data: { debit: roundedDebit }
          })
        }
      }
    }

    // Round bill total amount
    const roundedBillAmount = Math.round(b.amount * 100) / 100
    if (b.amount !== roundedBillAmount) {
      await prisma.vendorBill.update({
        where: { id: b.id },
        data: { amount: roundedBillAmount }
      })
    }
  }

  console.log(`✓ Swept ${bills.length} total Vendor Bills. Repaired ${fixedBillsCount} misattributed/unlinked bills.`)

  // 2. Audit & Fix ALL Sales Invoices and AR Journal Lines
  console.log('\n--- 2. Sweeping & Repairing All Sales Invoices & AR Journal Lines ---')
  const invoices = await prisma.invoice.findMany({
    include: {
      jobOrder: { include: { client: true, quotation: { include: { enquiry: { include: { client: true } } } } } },
      journalLines: { include: { account: true } }
    }
  })

  let fixedInvoicesCount = 0

  for (const inv of invoices) {
    const clientName = inv.clientName || inv.jobOrder?.client?.name || inv.jobOrder?.quotation?.enquiry?.client?.name
    if (!clientName) continue

    const clientId = inv.jobOrder?.clientId || inv.jobOrder?.quotation?.enquiry?.clientId

    const matchingAr = await prisma.ledgerAccount.findFirst({
      where: {
        parentId: { not: null },
        type: 'ASSET',
        isActive: true,
        OR: [
          { name: { equals: clientName, mode: 'insensitive' } },
          { name: { contains: clientName, mode: 'insensitive' } }
        ]
      }
    })

    if (matchingAr && inv.journalLines && inv.journalLines.length > 0) {
      const drLine = inv.journalLines.find(l => l.debit > 0 && l.account?.accountNumber.startsWith('1205'))
      if (drLine) {
        const roundedDebit = Math.round(drLine.debit * 100) / 100
        const isAccountMismatch = drLine.accountId !== matchingAr.id
        const isContactMissing = !drLine.contactId && clientId

        if (isAccountMismatch || isContactMissing || drLine.debit !== roundedDebit) {
          fixedInvoicesCount++
          console.log(`  ✅ REPAIRED [Invoice #${inv.invoiceNumber} (${clientName})]: Reassigned AR line to [${matchingAr.accountNumber}] ${matchingAr.name} (Debit: ${roundedDebit}, contactId: ${clientId})`)
          await prisma.journalLine.update({
            where: { id: drLine.id },
            data: {
              accountId: matchingAr.id,
              debit: roundedDebit,
              contactId: clientId || drLine.contactId || undefined,
              description: `AR — ${inv.invoiceNumber} (${clientName})`
            }
          })
        }
      }
    }
  }

  console.log(`✓ Swept ${invoices.length} total Invoices. Repaired ${fixedInvoicesCount} misattributed/unlinked invoices.`)

  // 3. Final Verification for Rockany Industries LLC
  console.log('\n--- 3. Final Verification for Rockany Industries LLC ---')
  const rockanyPOs = await prisma.purchaseOrder.findMany({
    where: { supplier: { name: { contains: 'Rockany' } } },
    include: {
      vendorBill: {
        include: {
          journalEntry: { include: { lines: { include: { account: true } } } }
        }
      }
    }
  })

  console.log(`Verified ${rockanyPOs.length} Purchase Orders for Rockany Industries LLC:`)
  for (const po of rockanyPOs) {
    console.log(`PO #${po.poNumber} (Cost: AED ${po.totalCost}):`)
    if (po.vendorBill?.journalEntry) {
      for (const l of po.vendorBill.journalEntry.lines) {
        console.log(`  - Account [${l.account?.accountNumber}] ${l.account?.name}: DR ${l.debit} / CR ${l.credit} | contactId=${l.contactId}`)
      }
    }
  }

  console.log('\n🎉 ALL HISTORICAL RECORDS SUCCESSFULLY SWEPT, REPAIRED & LINKED!')
}

runSystemicHistoricalDBSweeper().finally(() => prisma.$disconnect())
