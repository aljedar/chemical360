// @ts-check
import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function upsertAccount(accountNumber, name, type, subType) {
  return prisma.ledgerAccount.upsert({
    where:  { accountNumber },
    update: { name, type, subType, isActive: true },
    create: { accountNumber, name, type, subType, isActive: true },
  })
}

async function main() {
  const today   = new Date()
  const results = {}

  // ══════════════════════════════════════════════════════════════════════════
  // 1.  CHART OF ACCOUNTS  (upsert so existing data is preserved)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n── Chart of Accounts ──────────────────────────────────")
  const arAcc        = await upsertAccount("1200", "Accounts Receivable",  "ASSET",     "CURRENT_ASSET")
  const pdcAcc       = await upsertAccount("1105", "PDC Received",         "ASSET",     "BANK")
  const inventoryAcc = await upsertAccount("1300", "Inventory",            "ASSET",     "CURRENT_ASSET")
  const vatRecAcc    = await upsertAccount("1400", "VAT Receivable",       "ASSET",     "CURRENT_ASSET")
  const apAcc        = await upsertAccount("2100", "Accounts Payable",     "LIABILITY", "CURRENT_LIABILITY")
  const vatPayAcc    = await upsertAccount("2200", "VAT Payable",          "LIABILITY", "CURRENT_LIABILITY")
  const salesAcc     = await upsertAccount("4000", "Sales Revenue",        "REVENUE",   "OPERATING_REVENUE")
  const cogsAcc      = await upsertAccount("5000", "Cost of Goods Sold",   "EXPENSE",   "COST_OF_SALES")
  console.log("   ✔  8 ledger accounts ready")

  // ══════════════════════════════════════════════════════════════════════════
  // 2.  CUSTOMER  — VAX International
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n── Customer ────────────────────────────────────────────")
  let client = await prisma.client.findFirst({ where: { name: "VAX International" } })
  if (!client) {
    client = await prisma.client.create({
      data: {
        name:       "VAX International",
        email:      "accounts@vaxintl.ae",
        phone:      "+971 4 100 2000",
        country:    "United Arab Emirates",
        trn:        "100200300400",
        clientCode: "VAX-001",
        address:    "Dubai, UAE",
        category:   "Corporate",
      },
    })
  }
  results.client = client
  console.log(`   ✔  Client: ${client.name}  (ID: ${client.id})`)

  // ══════════════════════════════════════════════════════════════════════════
  // 3.  SALES FLOW  — Enquiry → Quotation → Job Order → DO → Invoice
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n── Sales Flow ──────────────────────────────────────────")

  // Enquiry
  let enquiry = await prisma.enquiry.findFirst({ where: { enquiryNumber: "ENQ-VAX-2026-001" } })
  if (!enquiry) {
    enquiry = await prisma.enquiry.create({
      data: {
        clientId:      client.id,
        enquiryNumber: "ENQ-VAX-2026-001",
        status:        "CONVERTED",
        description:   "Industrial equipment supply & installation",
      },
    })
  }
  console.log(`   ✔  Enquiry: ${enquiry.enquiryNumber}`)

  // Quotation
  let quotation = await prisma.quotation.findFirst({ where: { quotationNumber: "QT-VAX-2026-001" } })
  if (!quotation) {
    quotation = await prisma.quotation.create({
      data: {
        enquiryId:       enquiry.id,
        quotationNumber: "QT-VAX-2026-001",
        status:          "APPROVED",
        finalStatus:     "WON",
        preparedBy:      "Sales Team",
        paymentTerms:    "PDC on Delivery",
        deliveryTerms:   "Ex-Works Dubai",
        validity:        "30 Days",
        quotationItems:  {
          create: [
            { itemCode: "PRD-001", name: "Industrial Equipment",  unitPrice: 12000, qty: 1, unit: "Unit" },
            { itemCode: "SVC-001", name: "Installation Service",  unitPrice: 6000,  qty: 1, unit: "Lot"  },
          ],
        },
      },
    })
  }
  console.log(`   ✔  Quotation: ${quotation.quotationNumber}`)

  // Job Order
  let jobOrder = await prisma.jobOrder.findFirst({ where: { jobOrderNumber: "JO-VAX-2026-001" } })
  if (!jobOrder) {
    jobOrder = await prisma.jobOrder.create({
      data: {
        jobOrderNumber: "JO-VAX-2026-001",
        clientId:       client.id,
        quotationId:    quotation.id,
        status:         "COMPLETED",
        totalPrice:     18000,
        totalCost:      9000,
        startDate:      new Date("2026-07-01"),
        dueDate:        today,
        deliveredAt:    today,
      },
    })
  }
  console.log(`   ✔  Job Order: ${jobOrder.jobOrderNumber}`)

  // Delivery Order
  let deliveryOrder = await prisma.deliveryOrder.findFirst({ where: { doNumber: "DO-VAX-2026-001" } })
  if (!deliveryOrder) {
    deliveryOrder = await prisma.deliveryOrder.create({
      data: {
        doNumber:  "DO-VAX-2026-001",
        jobOrderId: jobOrder.id,
        status:    "DELIVERED",
        remarks:   "Delivered to VAX International premises",
      },
    })
  }
  console.log(`   ✔  Delivery Order: ${deliveryOrder.doNumber}`)

  // Tax Invoice
  const subtotalSales = 18000
  const vatSales      = subtotalSales * 0.05   // 900
  const totalSales    = subtotalSales + vatSales // 18900
  const cogsSales     = 9000

  let invoice = await prisma.invoice.findFirst({ where: { invoiceNumber: "JSF-TINV-26-VAX01" } })
  if (!invoice) {
    invoice = await prisma.invoice.create({
      data: {
        invoiceNumber:   "JSF-TINV-26-VAX01",
        deliveryOrderId: deliveryOrder.id,
        jobOrderId:      jobOrder.id,
        type:            "TAX",
        amount:          totalSales,
        vatAmount:       vatSales,
        status:          "ISSUED",
        issuedAt:        today,
        dueDate:         today,
        clientName:      "VAX International",
        clientTrn:       "100200300400",
        clientAddress:   "Dubai, UAE",
        clientEmail:     "accounts@vaxintl.ae",
        remarks:         "PDC payment on delivery.",
        items: {
          create: [
            { description: "Industrial Equipment", unitPrice: 12000, quantity: 1, total: 12000, unit: "Unit" },
            { description: "Installation Service",  unitPrice: 6000,  quantity: 1, total: 6000,  unit: "Lot"  },
          ],
        },
      },
    })
  }
  results.invoice = invoice
  console.log(`   ✔  Tax Invoice: ${invoice.invoiceNumber}  —  AED ${totalSales.toLocaleString()}`)

  // ── AUTO-JOURNAL: Sales Invoice ─────────────────────────────────────────────
  let salesJournal = await prisma.journalEntry.findFirst({ where: { sourceId: invoice.id, sourceType: "INVOICE" } })
  if (!salesJournal) {
    salesJournal = await prisma.journalEntry.create({
      data: {
        date:        today,
        description: `Sales Invoice: ${invoice.invoiceNumber}`,
        reference:   invoice.invoiceNumber,
        status:      "POSTED",
        sourceType:  "INVOICE",
        sourceId:    invoice.id,
        createdBy:   "SYSTEM",
        lines: {
          create: [
            { accountId: arAcc.id,        debit: totalSales,    credit: 0,            description: `AR — ${invoice.invoiceNumber}`,              contactId: client.id, invoiceId: invoice.id },
            { accountId: salesAcc.id,     debit: 0,             credit: subtotalSales, description: `Sales Revenue — ${invoice.invoiceNumber}`,   invoiceId: invoice.id },
            { accountId: vatPayAcc.id,    debit: 0,             credit: vatSales,      description: `VAT Output — ${invoice.invoiceNumber}`,      invoiceId: invoice.id },
            { accountId: cogsAcc.id,      debit: cogsSales,     credit: 0,             description: `COGS — ${invoice.invoiceNumber}`,            invoiceId: invoice.id },
            { accountId: inventoryAcc.id, debit: 0,             credit: cogsSales,     description: `Inventory Relief — ${invoice.invoiceNumber}`, invoiceId: invoice.id },
          ],
        },
      },
    })
    await prisma.customerTransaction.create({
      data: {
        clientId:       client.id,
        type:           "INVOICE",
        reference:      invoice.invoiceNumber,
        description:    `Tax Invoice ${invoice.invoiceNumber}`,
        amount:         totalSales,
        invoiceId:      invoice.id,
        journalEntryId: salesJournal.id,
        date:           today,
      },
    })
  }
  results.salesJournal = salesJournal
  console.log(`   ✔  AUTO JOURNAL (Invoice): DR AR 18,900 / CR Sales 18,000 / CR VAT 900 / DR COGS 9,000 / CR Inventory 9,000`)

  // ── PDC PAYMENT ────────────────────────────────────────────────────────────
  let receipt = await prisma.paymentReceipt.findFirst({ where: { invoiceId: invoice.id } })
  if (!receipt) {
    const payJournal = await prisma.journalEntry.create({
      data: {
        date:        today,
        description: `PDC Received: ${invoice.invoiceNumber}`,
        reference:   "CHQ-VAX-2026-001",
        status:      "POSTED",
        sourceType:  "PAYMENT",
        sourceId:    invoice.id,
        createdBy:   "SYSTEM",
        lines: {
          create: [
            { accountId: pdcAcc.id, debit: totalSales, credit: 0,           description: `PDC — ${invoice.invoiceNumber}`, invoiceId: invoice.id },
            { accountId: arAcc.id,  debit: 0,           credit: totalSales,  description: `AR cleared — ${invoice.invoiceNumber}`, contactId: client.id, invoiceId: invoice.id },
          ],
        },
      },
    })
    receipt = await prisma.paymentReceipt.create({
      data: {
        receiptNumber:  "RCPT-2026-VAX01",
        date:           today,
        amount:         totalSales,
        reference:      "CHQ-VAX-2026-001",
        paymentMode:    "PDC",
        dueDate:        today,
        notes:          "Post-dated cheque received on delivery",
        invoiceId:      invoice.id,
        accountId:      pdcAcc.id,
        journalEntryId: payJournal.id,
      },
    })
    await prisma.invoice.update({ where: { id: invoice.id }, data: { amountPaid: totalSales, status: "PAID" } })
    await prisma.customerTransaction.create({
      data: {
        clientId:       client.id,
        type:           "PAYMENT",
        reference:      "RCPT-2026-VAX01",
        description:    `PDC received — ${invoice.invoiceNumber}`,
        amount:         totalSales,
        invoiceId:      invoice.id,
        paymentId:      receipt.id,
        journalEntryId: payJournal.id,
        date:           today,
      },
    })
    results.payJournal = payJournal
  }
  results.receipt = receipt
  console.log(`   ✔  PDC PAYMENT: RCPT-2026-VAX01  —  AED ${totalSales.toLocaleString()} (Cheque: CHQ-VAX-2026-001)`)
  console.log(`   ✔  AUTO JOURNAL (Payment): DR PDC Received 18,900 / CR AR 18,900`)

  // ══════════════════════════════════════════════════════════════════════════
  // 4.  VENDOR — VAX International (Vendor)
  // ══════════════════════════════════════════════════════════════════════════
  console.log("\n── Vendor Flow ─────────────────────────────────────────")

  let supplier = await prisma.supplier.findFirst({ where: { name: "VAX International (Vendor)" } })
  if (!supplier) {
    supplier = await prisma.supplier.create({
      data: {
        name:         "VAX International (Vendor)",
        email:        "supply@vaxintl.ae",
        phone:        "+971 4 100 3000",
        country:      "United Arab Emirates",
        trn:          "100200300401",
        supplierCode: "VSUP-001",
        address:      "Dubai, UAE",
        status:       "APPROVED",
        category:     "Equipment Supplier",
      },
    })
  }
  results.supplier = supplier
  console.log(`   ✔  Supplier: ${supplier.name}  (ID: ${supplier.id})`)

  // Vendor Bill
  const subtotalBill = 12000
  const vatBill      = subtotalBill * 0.05   // 600
  const totalBill    = subtotalBill + vatBill  // 12600

  let vendorBill = await prisma.vendorBill.findFirst({ where: { billNumber: "BILL-VAX-2026-001" } })
  if (!vendorBill) {
    vendorBill = await prisma.vendorBill.create({
      data: {
        billNumber:  "BILL-VAX-2026-001",
        vendorName:  "VAX International (Vendor)",
        supplierId:  supplier.id,
        date:        today,
        dueDate:     new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000),
        amount:      totalBill,
        vatAmount:   vatBill,
        status:      "OPEN",
        notes:       "Supply of industrial equipment",
        items: {
          create: [
            { description: "Industrial Equipment Supply", quantity: 1, unitPrice: 12000, total: 12000 },
          ],
        },
      },
    })
  }
  results.vendorBill = vendorBill
  console.log(`   ✔  Vendor Bill: ${vendorBill.billNumber}  —  AED ${totalBill.toLocaleString()}`)

  // ── AUTO-JOURNAL: Vendor Bill ───────────────────────────────────────────────
  let billJournal = await prisma.journalEntry.findFirst({ where: { reference: vendorBill.billNumber } })
  if (!billJournal) {
    billJournal = await prisma.journalEntry.create({
      data: {
        date:        today,
        description: `Purchase Bill: ${vendorBill.billNumber}`,
        reference:   vendorBill.billNumber,
        status:      "POSTED",
        sourceType:  "BILL",
        sourceId:    vendorBill.id,
        createdBy:   "SYSTEM",
        lines: {
          create: [
            { accountId: inventoryAcc.id, debit: subtotalBill, credit: 0,          description: `Inventory — ${vendorBill.billNumber}`,       billId: vendorBill.id },
            { accountId: vatRecAcc.id,    debit: vatBill,       credit: 0,          description: `VAT Input — ${vendorBill.billNumber}`,        billId: vendorBill.id },
            { accountId: apAcc.id,        debit: 0,             credit: totalBill,  description: `AP — ${vendorBill.billNumber}`,               billId: vendorBill.id, contactId: supplier.id },
          ],
        },
      },
    })
    await prisma.vendorBill.update({ where: { id: vendorBill.id }, data: { journalEntryId: billJournal.id } })
  }
  results.billJournal = billJournal
  console.log(`   ✔  AUTO JOURNAL (Bill): DR Inventory 12,000 / DR VAT Receivable 600 / CR AP 12,600`)

  // ══════════════════════════════════════════════════════════════════════════
  // 5.  REPORTING
  // ══════════════════════════════════════════════════════════════════════════
  const allLines = await prisma.journalLine.findMany({
    where:   { journalEntry: { status: "POSTED" } },
    include: { account: true, journalEntry: true },
    orderBy: { journalEntry: { date: "asc" } },
  })

  // Trial Balance map
  const tb = new Map()
  for (const l of allLines) {
    const key = `${l.account.accountNumber}|||${l.account.name}|||${l.account.type}`
    if (!tb.has(key)) tb.set(key, { dr: 0, cr: 0 })
    const entry = tb.get(key)
    entry.dr += l.debit
    entry.cr += l.credit
  }

  // VAT (current month)
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const outputVatLines = allLines.filter(l =>
    l.account.name.toUpperCase().includes("VAT PAYABLE") && l.credit > 0 && new Date(l.journalEntry.date) >= monthStart
  )
  const inputVatLines = allLines.filter(l => {
    const desc = (l.description ?? "").toUpperCase()
    const name = l.account.name.toUpperCase()
    return (name.includes("VAT RECEIVABLE") || (l.billId && desc.includes("VAT"))) && l.debit > 0 && new Date(l.journalEntry.date) >= monthStart
  })
  const outputVat = outputVatLines.reduce((s, l) => s + l.credit, 0)
  const inputVat  = inputVatLines.reduce((s, l) => s + l.debit, 0)
  const netVat    = outputVat - inputVat

  // P&L
  const revenue     = allLines.filter(l => l.account.type === "REVENUE" && l.credit > 0).reduce((s,l)=>s+l.credit,0)
  const cogs        = allLines.filter(l => l.account.name.toUpperCase().includes("COST OF GOODS") && l.debit > 0).reduce((s,l)=>s+l.debit,0)
  const grossProfit = revenue - cogs

  // Balance Sheet
  const totalAssets = [...tb.entries()]
    .filter(([k]) => k.includes("|||ASSET"))
    .reduce((s,[,v]) => s + (v.dr - v.cr), 0)
  const totalLiab = [...tb.entries()]
    .filter(([k]) => k.includes("|||LIABILITY"))
    .reduce((s,[,v]) => s + (v.cr - v.dr), 0)
  const equity = totalAssets - totalLiab

  results.tb = tb; results.outputVat = outputVat; results.inputVat = inputVat
  results.netVat = netVat; results.revenue = revenue; results.cogs = cogs
  results.grossProfit = grossProfit; results.totalAssets = totalAssets
  results.totalLiab = totalLiab; results.equity = equity

  // ── Print Reports ──
  const hr = "─".repeat(68)
  console.log("\n\n" + "═".repeat(68))
  console.log("  TRIAL BALANCE  (All Posted Entries)")
  console.log("═".repeat(68))
  console.log(`  ${"Account".padEnd(40)} ${"DR".padStart(10)} ${"CR".padStart(10)}`)
  console.log(hr)
  let tDR = 0, tCR = 0
  for (const [key, val] of tb.entries()) {
    const [no, name] = key.split("|||")
    const label = `${no} ${name}`.substring(0, 39)
    console.log(`  ${label.padEnd(40)} ${val.dr.toFixed(2).padStart(10)} ${val.cr.toFixed(2).padStart(10)}`)
    tDR += val.dr; tCR += val.cr
  }
  console.log(hr)
  console.log(`  ${"TOTAL".padEnd(40)} ${tDR.toFixed(2).padStart(10)} ${tCR.toFixed(2).padStart(10)}`)

  console.log("\n" + "═".repeat(68))
  console.log("  VAT RETURN  (Current Month)")
  console.log("═".repeat(68))
  console.log(`  Output VAT (Sales):                       AED ${outputVat.toFixed(2).padStart(10)}`)
  console.log(`  Input VAT  (Purchases):                   AED ${inputVat.toFixed(2).padStart(10)}`)
  console.log(hr)
  console.log(`  NET VAT DUE TO FTA:                       AED ${netVat.toFixed(2).padStart(10)}`)

  console.log("\n" + "═".repeat(68))
  console.log("  INCOME STATEMENT")
  console.log("═".repeat(68))
  console.log(`  Sales Revenue:                            AED ${revenue.toFixed(2).padStart(10)}`)
  console.log(`  Cost of Goods Sold:                       AED ${cogs.toFixed(2).padStart(10)}`)
  console.log(hr)
  console.log(`  GROSS PROFIT:                             AED ${grossProfit.toFixed(2).padStart(10)}`)

  console.log("\n" + "═".repeat(68))
  console.log("  BALANCE SHEET  (Simplified)")
  console.log("═".repeat(68))
  console.log(`  Total Assets:                             AED ${totalAssets.toFixed(2).padStart(10)}`)
  console.log(`  Total Liabilities:                        AED ${totalLiab.toFixed(2).padStart(10)}`)
  console.log(hr)
  console.log(`  EQUITY (Assets − Liabilities):            AED ${equity.toFixed(2).padStart(10)}`)
  console.log("\n" + "═".repeat(68) + "\n")

  return results
}

main()
  .then(() => { console.log("✅  VAX International demo flow complete!\n"); process.exit(0) })
  .catch(err => { console.error("\n❌  Error:", err.message, "\n", err); process.exit(1) })
  .finally(() => prisma.$disconnect())
