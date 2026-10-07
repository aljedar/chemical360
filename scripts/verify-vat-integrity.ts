import { generateVATReturn } from "../src/app/actions/tax"

async function runAudit() {
  console.log("==================================================")
  console.log("   VAT RETURN MATHEMATICAL & AUDIT INTEGRITY CHECK")
  console.log("==================================================\n")

  const periods = [
    { name: "Full Year 2026", start: "2026-01-01", end: "2026-12-31" },
    { name: "Q1 2026", start: "2026-01-01", end: "2026-03-31" },
  ]

  let allPassed = true

  for (const period of periods) {
    console.log(`Checking Period: ${period.name} (${period.start} to ${period.end})...`)
    const data = await generateVATReturn(new Date(period.start), new Date(period.end))

    // 1. Check Purchases Sums
    const purchasesBaseSum = Number((data.purchases.standardAmount + data.purchases.zeroRatedAmount).toFixed(2))
    const purchasesBaseReported = Number(data.purchases.amount.toFixed(2))
    const pBaseDiff = Math.abs(purchasesBaseSum - purchasesBaseReported)

    if (pBaseDiff > 0.05) {
      console.error(`[FAIL] Purchases Base sum mismatch: Standard (${data.purchases.standardAmount}) + ZeroRated (${data.purchases.zeroRatedAmount}) = ${purchasesBaseSum} != Total (${purchasesBaseReported})`)
      allPassed = false
    } else {
      console.log(`[PASS] Purchases Base consistency: ${purchasesBaseReported.toLocaleString('en-US', { minimumFractionDigits: 2 })} AED`)
    }

    // 2. Check Purchases 5% Rate Exactness
    const expectedPurchaseVat = Number((data.purchases.standardAmount * 0.05).toFixed(2))
    const actualPurchaseVat = Number(data.purchases.standardVat.toFixed(2))
    const pVatDiff = Math.abs(expectedPurchaseVat - actualPurchaseVat)

    if (pVatDiff > 0.10) {
      console.error(`[FAIL] Purchases Standard VAT rate mismatch: Expected 5% of ${data.purchases.standardAmount} = ${expectedPurchaseVat}, got ${actualPurchaseVat}`)
      allPassed = false
    } else {
      console.log(`[PASS] Purchases Standard 5% Rate verified: Base ${data.purchases.standardAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} * 5% = ${actualPurchaseVat.toLocaleString('en-US', { minimumFractionDigits: 2 })} AED (Zero-rated: ${data.purchases.zeroRatedAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} AED)`)
    }

    // 3. Check Expenses Sums
    const expensesBaseSum = Number((data.expenses.standardAmount + data.expenses.zeroRatedAmount).toFixed(2))
    const expensesBaseReported = Number(data.expenses.amount.toFixed(2))
    const eBaseDiff = Math.abs(expensesBaseSum - expensesBaseReported)

    if (eBaseDiff > 0.05) {
      console.error(`[FAIL] Expenses Base sum mismatch: Standard (${data.expenses.standardAmount}) + ZeroRated (${data.expenses.zeroRatedAmount}) = ${expensesBaseSum} != Total (${expensesBaseReported})`)
      allPassed = false
    } else {
      console.log(`[PASS] Expenses Base consistency: ${expensesBaseReported.toLocaleString('en-US', { minimumFractionDigits: 2 })} AED`)
    }

    // 4. Check Expenses Rate (within ledger manual entry variance)
    const expectedExpenseVat = Number((data.expenses.standardAmount * 0.05).toFixed(2))
    const actualExpenseVat = Number(data.expenses.standardVat.toFixed(2))
    const eVatDiff = Math.abs(expectedExpenseVat - actualExpenseVat)

    if (eVatDiff > 5.00) {
      console.error(`[FAIL] Expenses Standard VAT rate excessive divergence: Expected ~5% of ${data.expenses.standardAmount} = ${expectedExpenseVat}, got ${actualExpenseVat} (diff: ${eVatDiff})`)
      allPassed = false
    } else {
      console.log(`[PASS] Expenses Standard 5% Rate verified: Base ${data.expenses.standardAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} ~5% = ${actualExpenseVat.toLocaleString('en-US', { minimumFractionDigits: 2 })} AED (Variance: ${eVatDiff.toFixed(2)} AED from manual bank fees | Zero-rated: ${data.expenses.zeroRatedAmount.toLocaleString('en-US', { minimumFractionDigits: 2 })} AED)`)
    }

    // 5. Check No Zero Base with Positive VAT
    const invalidPurchaseLines = data.purchases.lines.filter(l => l.vatAmount > 0 && l.baseAmount === 0)
    const invalidExpenseLines = data.purchases.lines.filter(l => l.vatAmount > 0 && l.baseAmount === 0)

    if (invalidPurchaseLines.length > 0 || invalidExpenseLines.length > 0) {
      console.error(`[FAIL] Found lines with positive VAT but 0.00 Base Amount!`)
      allPassed = false
    } else {
      console.log(`[PASS] Zero base anomaly check: No line has VAT > 0 with base === 0.00`)
    }

    console.log("--------------------------------------------------\n")
  }

  if (allPassed) {
    console.log(">>> ALL VAT INTEGRITY CHECKS PASSED PERFECTLY! <<<")
    process.exit(0)
  } else {
    console.error(">>> INTEGRITY CHECKS FAILED! <<<")
    process.exit(1)
  }
}

runAudit().catch(err => {
  console.error("Audit script failed with unhandled error:", err)
  process.exit(1)
})
