"use server"

import { prisma } from "@/lib/prisma"
import { getUaeStartOfDay, getUaeEndOfDay } from "@/lib/date-utils"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sendEmail, emailTemplates } from "@/lib/mail";
import { format } from "date-fns";

export type VATLine = {
  journalEntryId: string
  reference:      string | null
  date:           Date
  description:    string | null
  baseAmount:     number
  vatAmount:      number
  sourceType:     string | null // "INVOICE" | "BILL" | "MANUAL"
  invoiceId:      string | null
  invoiceNumber:  string | null
  billId:         string | null
  billNumber:     string | null
}

export type VATReturnData = {
  periodStart: Date
  periodEnd:   Date
  sales: {
    amount: number
    vat:    number
    lines:  VATLine[]
  }
  purchases: {
    amount:          number
    vat:             number
    standardAmount:  number
    standardVat:     number
    zeroRatedAmount: number
    lines:           VATLine[]
  }
  expenses: {
    amount:          number
    vat:             number
    standardAmount:  number
    standardVat:     number
    zeroRatedAmount: number
    lines:           VATLine[]
  }
  netVatDue: number
}

export async function generateVATReturn(startDateRaw: Date | string, endDateRaw: Date | string): Promise<VATReturnData> {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  } catch (err: any) {
    if (err?.message?.includes("headers") || err?.message?.includes("request scope")) {
      // CLI / Audit script context without Next.js HTTP request scope
    } else {
      throw err;
    }
  }
  const startDate = getUaeStartOfDay(startDateRaw);
  const endDate = getUaeEndOfDay(endDateRaw);

  // Fetch every POSTED journal line in the period with full context
  const lines = await prisma.journalLine.findMany({
    where: {
      journalEntry: {
        status: "POSTED",
        date: { gte: startDate, lte: endDate }
      }
    },
    include: {
      account: true,
      journalEntry: {
        select: {
          id: true,
          reference: true,
          date: true,
          sourceType: true,
          sourceId: true,
        }
      },
      invoice: { select: { id: true, invoiceNumber: true } },
      bill:    { select: { id: true, billNumber: true } },
    }
  })

  let salesAmount     = 0
  let salesVat        = 0
  let purchasesAmount = 0
  let purchasesVat    = 0
  let expensesAmount  = 0
  let expensesVat     = 0

  const outputMap = new Map<string, VATLine>()
  const inputMap  = new Map<string, VATLine & { _isExpenseFlow?: boolean }>()

  for (const line of lines) {
    const accountName = line.account.name.toUpperCase()
    const accNo       = line.account.accountNumber
    const lineDesc    = (line.description ?? "").toUpperCase()
    const sourceType  = line.journalEntry.sourceType

    const isVatPayable    = accNo === "29090001" || accountName.includes("VAT PAYABLE") || accountName.includes("OUTPUT VAT") || accountName.includes("VAT SALES")
    const isVatReceivable = accNo === "29090005" || accNo === "29090004" || accountName.includes("VAT RECEIVABLE") || accountName.includes("INPUT VAT") || accountName.includes("VAT PURCHASE") || accountName.includes("VAT EXPENSE")
    
    const isBillVatLine   = (line.billId != null || sourceType === "BILL") &&
                             line.debit > 0 &&
                             (lineDesc.includes("VAT") || accountName.includes("VAT"))

    const isRevenue       = accNo.startsWith("4")

    // Exclude monetary and financial accounts (Cash, Bank, Debtors, PDC, Guarantee, Advances)
    const isMonetaryAsset = accNo.startsWith("10") || 
                            accNo === "1100" || 
                            accNo.startsWith("1201") || 
                            accNo.startsWith("1202") || 
                            accNo.startsWith("1203") || 
                            accNo.startsWith("1200") || 
                            accNo.startsWith("1205") || 
                            accNo.startsWith("1207") || 
                            accNo.startsWith("1215") ||
                            accountName.includes("BANK") ||
                            accountName.includes("CASH")

    // Purchases include Direct Costs (5xxx), Fixed Assets / Machineries (11xx), and Inventory (1250, 13xx)
    const isPurchase      = sourceType !== "INVOICE" && 
                            !isVatReceivable && 
                            !isVatPayable && 
                            !isBillVatLine && 
                            !accNo.startsWith("6") && 
                            !accNo.startsWith("2") && 
                            !accNo.startsWith("3") && 
                            !accNo.startsWith("4") && 
                            ((sourceType === "BILL" || line.billId != null) || (!isMonetaryAsset && (accNo.startsWith("5") || accNo.startsWith("1"))))

    // Expenses include Operating Expenses (6xxx)
    const isExpense       = accNo.startsWith("6") && sourceType !== "INVOICE"

    // Resolve billId / invoiceId — use line FK first, fall back to journalEntry.sourceId
    const resolvedInvoiceId = line.invoiceId ?? (sourceType === "INVOICE" ? line.journalEntry.sourceId : null)
    const resolvedBillId    = line.billId    ?? (sourceType === "BILL"    ? line.journalEntry.sourceId : null)

    const getOutputEntry = () => {
      if (!outputMap.has(line.journalEntry.id)) {
        outputMap.set(line.journalEntry.id, {
          journalEntryId: line.journalEntry.id,
          reference:      line.journalEntry.reference,
          date:           line.journalEntry.date,
          description:    line.description,
          baseAmount:     0,
          vatAmount:      0,
          sourceType:     sourceType,
          invoiceId:      resolvedInvoiceId,
          invoiceNumber:  line.invoice?.invoiceNumber ?? null,
          billId:         resolvedBillId,
          billNumber:     line.bill?.billNumber ?? null,
        })
      }
      return outputMap.get(line.journalEntry.id)!
    }

    const getInputEntry = () => {
      if (!inputMap.has(line.journalEntry.id)) {
        inputMap.set(line.journalEntry.id, {
          journalEntryId: line.journalEntry.id,
          reference:      line.journalEntry.reference,
          date:           line.journalEntry.date,
          description:    line.description,
          baseAmount:     0,
          vatAmount:      0,
          sourceType:     sourceType,
          invoiceId:      resolvedInvoiceId,
          invoiceNumber:  line.invoice?.invoiceNumber ?? null,
          billId:         resolvedBillId,
          billNumber:     line.bill?.billNumber ?? null,
          _isExpenseFlow: false,
        })
      }
      return inputMap.get(line.journalEntry.id)!
    }

    // ── Output VAT (Sales): credit side of VAT Output / Sales accounts ────────
    if ((isVatPayable || sourceType === "INVOICE") && line.credit > 0 && (accNo.startsWith("2909") || accountName.includes("VAT"))) {
      salesVat += line.credit
      getOutputEntry().vatAmount += line.credit
    }

    // ── Input VAT: debit side of VAT Purchase / Expense accounts ─
    if ((isVatReceivable || isBillVatLine) && line.debit > 0) {
      const entry = getInputEntry()
      entry.vatAmount += line.debit
      if (accNo === "29090004" || accountName.includes("EXPENSE")) {
        entry._isExpenseFlow = true
      }
    }

    // ── Revenue totals (sales base excl. VAT) ────────────────────────────────
    if (isRevenue) {
      if (line.credit > 0) {
        salesAmount += line.credit
        getOutputEntry().baseAmount += line.credit
      }
      if (line.debit  > 0) {
        salesAmount -= line.debit
        getOutputEntry().baseAmount -= line.debit
      }
    }

    // ── Purchases base amount ────────────────────────────────────────────────
    if (isPurchase) {
      const entry = getInputEntry()
      if (line.debit  > 0) {
        entry.baseAmount += line.debit
      }
      if (line.credit > 0) {
        entry.baseAmount -= line.credit
      }
    }

    // ── Expenses base amount ─────────────────────────────────────────────────
    if (isExpense) {
      const entry = getInputEntry()
      entry._isExpenseFlow = true // Mark this journal as primarily an expense
      if (line.debit  > 0) {
        entry.baseAmount += line.debit
      }
      if (line.credit > 0) {
        entry.baseAmount -= line.credit
      }
    }
  }

  const purchaseLines: VATLine[] = []
  const expenseLines: VATLine[] = []

  let purchasesStandardAmount = 0
  let purchasesStandardVat = 0
  let purchasesZeroRatedAmount = 0

  let expensesStandardAmount = 0
  let expensesStandardVat = 0
  let expensesZeroRatedAmount = 0

  for (const entry of Array.from(inputMap.values())) {
    if (entry.baseAmount === 0 && entry.vatAmount === 0) continue;
    
    const { _isExpenseFlow, ...vatLine } = entry

    // Self-healing fallback: If VAT was recorded (> 0) but base amount was missing (0.00),
    // derive the base taxable amount from statutory 5% rate so base amount is never 0.00.
    if (vatLine.vatAmount > 0 && vatLine.baseAmount === 0) {
      vatLine.baseAmount = Number((vatLine.vatAmount / 0.05).toFixed(2))
    }

    if (_isExpenseFlow) {
      expensesAmount += vatLine.baseAmount
      expensesVat += vatLine.vatAmount
      if (vatLine.vatAmount > 0) {
        expensesStandardAmount += vatLine.baseAmount
        expensesStandardVat += vatLine.vatAmount
      } else {
        expensesZeroRatedAmount += vatLine.baseAmount
      }
      expenseLines.push(vatLine)
    } else {
      purchasesAmount += vatLine.baseAmount
      purchasesVat += vatLine.vatAmount
      if (vatLine.vatAmount > 0) {
        purchasesStandardAmount += vatLine.baseAmount
        purchasesStandardVat += vatLine.vatAmount
      } else {
        purchasesZeroRatedAmount += vatLine.baseAmount
      }
      purchaseLines.push(vatLine)
    }
  }

  return {
    periodStart: startDate,
    periodEnd:   endDate,
    sales: {
      amount: salesAmount,
      vat:    salesVat,
      lines:  Array.from(outputMap.values()).filter(l => l.baseAmount !== 0 || l.vatAmount !== 0).sort((a, b) => a.date.getTime() - b.date.getTime()),
    },
    purchases: {
      amount:          purchasesAmount,
      vat:             purchasesVat,
      standardAmount:  purchasesStandardAmount,
      standardVat:     purchasesStandardVat,
      zeroRatedAmount: purchasesZeroRatedAmount,
      lines:           purchaseLines.sort((a, b) => a.date.getTime() - b.date.getTime()),
    },
    expenses: {
      amount:          expensesAmount,
      vat:             expensesVat,
      standardAmount:  expensesStandardAmount,
      standardVat:     expensesStandardVat,
      zeroRatedAmount: expensesZeroRatedAmount,
      lines:           expenseLines.sort((a, b) => a.date.getTime() - b.date.getTime()),
    },
    netVatDue: salesVat - (purchasesVat + expensesVat),
  }
}

export async function sendVatReturnReminderAction(startDateRaw: string, endDateRaw: string, customRecipient?: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  } catch (err: any) {
    if (!err?.message?.includes("headers") && !err?.message?.includes("request scope")) {
      throw err;
    }
  }

  const startDate = new Date(startDateRaw);
  const endDate = new Date(endDateRaw);
  const data = await generateVATReturn(startDate, endDate);

  // In UAE VAT, deadline is the 28th of the month following the end of the tax period
  const endMonth = endDate.getMonth();
  const endYear = endDate.getFullYear();
  const deadlineDateObj = new Date(endYear, endMonth + 1, 28);
  const deadlineStr = format(deadlineDateObj, "dd MMMM yyyy");

  const now = new Date();
  const diffTime = deadlineDateObj.getTime() - now.getTime();
  const daysLeft = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const startFormatted = format(startDate, "dd/MM/yyyy");
  const endFormatted = format(endDate, "dd/MM/yyyy");
  const periodName = `${startFormatted} – ${endFormatted}`;

  const recipient = (customRecipient && customRecipient.trim().length > 0)
    ? customRecipient.trim()
    : "info@rockanyplus.com";

  const template = emailTemplates.vatFilingReminder({
    periodName,
    startDate: startFormatted,
    endDate: endFormatted,
    deadlineDate: deadlineStr,
    salesVat: data.sales.vat,
    purchasesVat: data.purchases.vat,
    expensesVat: data.expenses.vat,
    netVatDue: data.netVatDue,
    daysLeft,
  });

  const result = await sendEmail({
    to: recipient,
    subject: template.subject,
    html: template.html,
  });

  return {
    success: result.success,
    recipient,
    periodName,
    deadlineDate: deadlineStr,
    daysLeft,
    netVatDue: data.netVatDue,
  };
}
