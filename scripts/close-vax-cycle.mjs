// @ts-check
import { PrismaClient } from "@prisma/client"
const prisma = new PrismaClient()

async function main() {
  console.log("\n💸  Closing VAX cycle — recording vendor payment...\n")

  // ── Find the vendor bill ───────────────────────────────────────────────────
  const bill = await prisma.vendorBill.findFirst({
    where: { billNumber: "BILL-VAX-2026-001" }
  })
  if (!bill) throw new Error("VAX Vendor Bill not found — run seed-vax-demo.mjs first")

  // ── Find AP account ────────────────────────────────────────────────────────
  const apAcc = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "Accounts Payable", mode: "insensitive" }, isActive: true }
  })
  if (!apAcc) throw new Error("Accounts Payable account not found")

  // ── Find bank account to pay from (PDC Received or any BANK) ─────────────
  const bankAcc = await prisma.ledgerAccount.findFirst({
    where: { subType: "BANK", isActive: true }
  })
  if (!bankAcc) throw new Error("No BANK account found in Chart of Accounts")

  console.log(`  Bill:        ${bill.billNumber}  —  AED ${bill.amount}`)
  console.log(`  AP Account:  ${apAcc.name}  (${apAcc.accountNumber})`)
  console.log(`  From:        ${bankAcc.name}  (${bankAcc.accountNumber})`)
  console.log(`  Amount:      AED ${bill.amount}  (full settlement)\n`)

  // ── Check if already paid ─────────────────────────────────────────────────
  if (bill.amountPaid >= bill.amount - 0.01) {
    console.log("  ℹ️  Bill already paid. Nothing to do.")
    return
  }

  const paymentAmount = bill.amount   // full settlement

  // ── Create journal entry: DR AP / CR Bank ─────────────────────────────────
  const today = new Date()
  const journalEntry = await prisma.journalEntry.create({
    data: {
      date:        today,
      description: `Vendor Payment: VAX International (Vendor) — BILL-VAX-2026-001`,
      reference:   "VPAY-BILL-VAX-2026-001",
      status:      "POSTED",
      sourceType:  "PAYMENT",
      sourceId:    bill.id,
      createdBy:   "SYSTEM",
      lines: {
        create: [
          {
            accountId:   apAcc.id,
            debit:       paymentAmount,
            credit:      0,
            description: `AP cleared — BILL-VAX-2026-001`,
            billId:      bill.id,
          },
          {
            accountId:   bankAcc.id,
            debit:       0,
            credit:      paymentAmount,
            description: `Bank payment to VAX International (Vendor)`,
            billId:      bill.id,
          },
        ]
      }
    }
  })

  // ── Create VendorPayment record ───────────────────────────────────────────
  const count = await prisma.vendorPayment.count()
  const payment = await prisma.vendorPayment.create({
    data: {
      paymentNumber:  `VPAY-2026-${String(count + 1).padStart(4, "0")}`,
      date:           today,
      amount:         paymentAmount,
      paymentMode:    "BANK_TRANSFER",
      reference:      "TT-VAX-2026-001",
      notes:          "Full settlement of BILL-VAX-2026-001",
      billId:         bill.id,
      accountId:      bankAcc.id,
      journalEntryId: journalEntry.id,
    }
  })

  // ── Update bill to PAID ───────────────────────────────────────────────────
  await prisma.vendorBill.update({
    where: { id: bill.id },
    data:  { amountPaid: paymentAmount, status: "PAID" }
  })

  console.log(`  ✔  VendorPayment:   ${payment.paymentNumber}`)
  console.log(`  ✔  Journal Entry:   ${journalEntry.id}`)
  console.log(`  ✔  Bill Status:     PAID`)
  console.log(`  ✔  Journal:         DR AP ${paymentAmount}  /  CR Bank ${paymentAmount}\n`)

  // ── Print updated Trial Balance ───────────────────────────────────────────
  const allLines = await prisma.journalLine.findMany({
    where:   { journalEntry: { status: "POSTED" } },
    include: { account: true }
  })

  const tb = new Map()
  for (const l of allLines) {
    const key = `${l.account.accountNumber}|${l.account.name}|${l.account.type}`
    if (!tb.has(key)) tb.set(key, { dr: 0, cr: 0 })
    tb.get(key).dr += l.debit
    tb.get(key).cr += l.credit
  }

  const hr = "─".repeat(68)
  console.log("═".repeat(68))
  console.log("  FINAL TRIAL BALANCE  (After Vendor Payment)")
  console.log("═".repeat(68))
  console.log(`  ${"Account".padEnd(38)} ${"DR".padStart(12)} ${"CR".padStart(12)}`)
  console.log(hr)
  let tDR = 0, tCR = 0
  for (const [key, v] of tb) {
    const [no, name] = key.split("|")
    const label = `${no}  ${name}`.substring(0,37)
    const net = v.dr - v.cr
    const flag = Math.abs(net) < 0.01 ? " ✓" : ""
    console.log(`  ${label.padEnd(38)} ${v.dr.toFixed(2).padStart(12)} ${v.cr.toFixed(2).padStart(12)}${flag}`)
    tDR += v.dr; tCR += v.cr
  }
  console.log(hr)
  console.log(`  ${"TOTAL".padEnd(38)} ${tDR.toFixed(2).padStart(12)} ${tCR.toFixed(2).padStart(12)}`)

  // VAT
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
  const outputVat = allLines.filter(l => l.account.name.toUpperCase().includes("VAT PAYABLE") && l.credit > 0 && new Date(l.journalEntry?.date ?? 0) >= monthStart).reduce((s,l)=>s+l.credit,0)
  const inputVat  = allLines.filter(l => (l.account.name.toUpperCase().includes("VAT RECEIVABLE") || (l.billId && (l.description??"").toUpperCase().includes("VAT"))) && l.debit > 0).reduce((s,l)=>s+l.debit,0)

  // P&L
  const revenue     = allLines.filter(l => l.account.type === "REVENUE" && l.credit > 0).reduce((s,l)=>s+l.credit,0)
  const cogs        = allLines.filter(l => l.account.name.toUpperCase().includes("COST OF GOODS") && l.debit > 0).reduce((s,l)=>s+l.debit,0)

  // Balance Sheet
  const totalAssets = [...tb.values()].filter((_, i) => [...tb.keys()][i].includes("|ASSET")).reduce((s,v)=>s+(v.dr-v.cr),0)
  const totalLiab   = [...tb.entries()].filter(([k])=>k.includes("|LIABILITY")).reduce((s,[,v])=>s+(v.cr-v.dr),0)

  console.log("\n" + "═".repeat(68))
  console.log("  VAT RETURN  (Current Month — After Full Cycle)")
  console.log("═".repeat(68))
  console.log(`  Output VAT (Sales):      AED ${outputVat.toFixed(2).padStart(10)}`)
  console.log(`  Input VAT  (Purchases):  AED ${inputVat.toFixed(2).padStart(10)}`)
  console.log(hr)
  console.log(`  NET VAT DUE TO FTA:      AED ${(outputVat - inputVat).toFixed(2).padStart(10)}`)

  console.log("\n" + "═".repeat(68))
  console.log("  INCOME STATEMENT  (After Full Cycle)")
  console.log("═".repeat(68))
  console.log(`  Sales Revenue:           AED ${revenue.toFixed(2).padStart(10)}`)
  console.log(`  Cost of Goods Sold:      AED ${cogs.toFixed(2).padStart(10)}`)
  console.log(hr)
  console.log(`  GROSS PROFIT:            AED ${(revenue - cogs).toFixed(2).padStart(10)}`)

  console.log("\n" + "═".repeat(68))
  console.log("  BALANCE SHEET  (After Full Cycle)")
  console.log("═".repeat(68))

  // Asset breakdown
  for (const [key, v] of tb) {
    if (!key.includes("|ASSET")) continue
    const [no, name] = key.split("|")
    const net = v.dr - v.cr
    if (Math.abs(net) > 0.01)
      console.log(`    ${("  " + no).slice(-4)}  ${name.padEnd(32)} AED ${net.toFixed(2).padStart(10)}`)
  }
  console.log(`  ${"Total Assets".padEnd(40)} AED ${totalAssets.toFixed(2).padStart(10)}`)
  console.log(hr)

  // Liability breakdown
  for (const [key, v] of tb) {
    if (!key.includes("|LIABILITY")) continue
    const [no, name] = key.split("|")
    const net = v.cr - v.dr
    if (Math.abs(net) > 0.01)
      console.log(`    ${("  " + no).slice(-4)}  ${name.padEnd(32)} AED ${net.toFixed(2).padStart(10)}`)
  }
  console.log(`  ${"Total Liabilities".padEnd(40)} AED ${totalLiab.toFixed(2).padStart(10)}`)
  console.log(hr)
  console.log(`  ${"EQUITY  (Assets - Liabilities)".padEnd(40)} AED ${(totalAssets - totalLiab).toFixed(2).padStart(10)}`)
  console.log("\n" + "═".repeat(68) + "\n")
}

main()
  .then(() => { console.log("✅  VAX cycle fully closed!\n"); process.exit(0) })
  .catch(err => { console.error("\n❌  Error:", err.message); process.exit(1) })
  .finally(() => prisma.$disconnect())
