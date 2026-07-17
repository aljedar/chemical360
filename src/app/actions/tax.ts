"use server"

import { prisma } from "@/lib/prisma"
import { getUaeStartOfDay, getUaeEndOfDay } from "@/lib/date-utils"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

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
    amount: number
    vat:    number
    lines:  VATLine[]
  }
  netVatDue: number
}

export async function generateVATReturn(startDateRaw: Date, endDateRaw: Date): Promise<VATReturnData> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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

  const outputMap = new Map<string, VATLine>()
  const inputMap  = new Map<string, VATLine>()

  for (const line of lines) {
    const accountName = line.account.name.toUpperCase()
    const accNo       = line.account.accountNumber
    const lineDesc    = (line.description ?? "").toUpperCase()

    const isVatPayable    = accountName.includes("VAT PAYABLE") || accountName.includes("OUTPUT VAT")
    const isVatReceivable = accountName.includes("VAT RECEIVABLE") || accountName.includes("INPUT VAT")
    // Fallback: bill journal line with "VAT" in description = Input VAT even if CoA account has no "VAT" in name
    const isBillVatLine   = (line.billId != null || line.journalEntry.sourceType === "BILL") &&
                             line.debit > 0 &&
                             (lineDesc.includes("VAT") || accountName.includes("VAT"))
    const isVatAny        = accountName.includes("VAT") || accNo === "29090001" || accNo === "2100"
    const isRevenue       = accNo.startsWith("4")
    const isExpense       = accNo.startsWith("5") || accNo.startsWith("6")

    // Resolve billId / invoiceId — use line FK first, fall back to journalEntry.sourceId
    const resolvedInvoiceId = line.invoiceId ?? (line.journalEntry.sourceType === "INVOICE" ? line.journalEntry.sourceId : null)
    const resolvedBillId    = line.billId    ?? (line.journalEntry.sourceType === "BILL"    ? line.journalEntry.sourceId : null)

    const getMapEntry = (map: Map<string, VATLine>) => {
      if (!map.has(line.journalEntry.id)) {
        map.set(line.journalEntry.id, {
          journalEntryId: line.journalEntry.id,
          reference:      line.journalEntry.reference,
          date:           line.journalEntry.date,
          description:    line.description,
          baseAmount:     0,
          vatAmount:      0,
          sourceType:     line.journalEntry.sourceType,
          invoiceId:      resolvedInvoiceId,
          invoiceNumber:  line.invoice?.invoiceNumber ?? null,
          billId:         resolvedBillId,
          billNumber:     line.bill?.billNumber ?? null,
        })
      }
      return map.get(line.journalEntry.id)!
    }

    // ── Output VAT (Sales): credit side of VAT Payable account ───────────────
    if ((isVatPayable || (!isVatReceivable && !isBillVatLine && isVatAny)) && line.credit > 0) {
      salesVat += line.credit
      getMapEntry(outputMap).vatAmount += line.credit
    }

    // ── Input VAT (Purchases): debit VAT Receivable OR any bill debit with "VAT" ─
    if ((isVatReceivable && line.debit > 0) || isBillVatLine) {
      // Avoid double-counting if already captured by isVatReceivable
      const alreadyCounted = isVatReceivable && isBillVatLine
      if (!alreadyCounted || isVatReceivable) {
        purchasesVat += line.debit
        getMapEntry(inputMap).vatAmount += line.debit
      }
    }

    // ── Revenue totals (sales base excl. VAT) ────────────────────────────────
    if (isRevenue) {
      if (line.credit > 0) {
        salesAmount += line.credit
        getMapEntry(outputMap).baseAmount += line.credit
      }
      if (line.debit  > 0) {
        salesAmount -= line.debit
        getMapEntry(outputMap).baseAmount -= line.debit
      }
    }

    // ── Expense / purchase base amount ────────────────────────────────────────
    if (isExpense) {
      if (line.debit  > 0) {
        purchasesAmount += line.debit
        getMapEntry(inputMap).baseAmount += line.debit
      }
      if (line.credit > 0) {
        purchasesAmount -= line.credit
        getMapEntry(inputMap).baseAmount -= line.credit
      }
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
      amount: purchasesAmount,
      vat:    purchasesVat,
      lines:  Array.from(inputMap.values()).filter(l => l.baseAmount !== 0 || l.vatAmount !== 0).sort((a, b) => a.date.getTime() - b.date.getTime()),
    },
    netVatDue: salesVat - purchasesVat,
  }
}
