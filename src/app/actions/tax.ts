"use server"

import { prisma } from "@/lib/prisma"

export type VATLine = {
  journalEntryId: string
  reference:      string | null
  date:           Date
  description:    string | null
  amount:         number        // the VAT credit or debit amount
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
    amount: number
    vat:    number
    lines:  VATLine[]
  }
  netVatDue: number
}

export async function generateVATReturn(startDate: Date, endDate: Date): Promise<VATReturnData> {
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

  const outputLines: VATLine[] = []
  const inputLines:  VATLine[] = []

  for (const line of lines) {
    const accountName = line.account.name.toUpperCase()
    const accNo       = line.account.accountNumber

    const isVatPayable    = accountName.includes("VAT PAYABLE")
    const isVatReceivable = accountName.includes("VAT RECEIVABLE")
    const isVatAny        = accountName.includes("VAT") || accNo === "29090001" || accNo === "2100"
    const isRevenue       = accNo.startsWith("4")
    const isExpense       = accNo.startsWith("5") || accNo.startsWith("6")

    const baseDetail: VATLine = {
      journalEntryId: line.journalEntry.id,
      reference:      line.journalEntry.reference,
      date:           line.journalEntry.date,
      description:    line.description,
      amount:         0,
      sourceType:     line.journalEntry.sourceType,
      invoiceId:      line.invoiceId ?? (line.journalEntry.sourceType === "INVOICE" ? line.journalEntry.sourceId : null),
      invoiceNumber:  line.invoice?.invoiceNumber ?? null,
      billId:         line.billId   ?? (line.journalEntry.sourceType === "BILL"    ? line.journalEntry.sourceId : null),
      billNumber:     line.bill?.billNumber ?? null,
    }

    // Output VAT — credit side of VAT Payable account
    if ((isVatPayable || (!isVatReceivable && isVatAny)) && line.credit > 0) {
      salesVat += line.credit
      outputLines.push({ ...baseDetail, amount: line.credit })
    }

    // Input VAT — debit side of VAT Receivable account
    if (isVatReceivable && line.debit > 0) {
      purchasesVat += line.debit
      inputLines.push({ ...baseDetail, amount: line.debit })
    }

    // Revenue totals (sales base amount)
    if (isRevenue) {
      if (line.credit > 0) salesAmount += line.credit
      if (line.debit  > 0) salesAmount -= line.debit
    }

    // Expense totals (purchase base amount)
    if (isExpense) {
      if (line.debit  > 0) purchasesAmount += line.debit
      if (line.credit > 0) purchasesAmount -= line.credit
    }
  }

  return {
    periodStart: startDate,
    periodEnd:   endDate,
    sales: {
      amount: salesAmount,
      vat:    salesVat,
      lines:  outputLines,
    },
    purchases: {
      amount: purchasesAmount,
      vat:    purchasesVat,
      lines:  inputLines,
    },
    netVatDue: salesVat - purchasesVat,
  }
}
