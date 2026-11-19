"use server"

import { prisma } from "@/lib/prisma"
import { getUaeStartOfDay, getUaeEndOfDay } from "@/lib/date-utils"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export type AccountBalance = {
  id: string;
  accountNumber: string;
  name: string;
  type: string;
  subType: string | null;
  parentId: string | null;
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
};

export async function getTrialBalance(startDateRaw?: Date | string, endDateRaw?: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let asOfDate: Date | undefined;
  if (endDateRaw) {
    asOfDate = getUaeEndOfDay(endDateRaw);
  } else if (startDateRaw) {
    asOfDate = getUaeEndOfDay(startDateRaw);
  }

  // Fetch all accounts
  const accounts = await prisma.ledgerAccount.findMany({
    orderBy: { accountNumber: 'asc' }
  });

  // Step 1 — collect all POSTED journal entry IDs (optionally up to a date).
  // We do this as a separate query to avoid Prisma groupBy + nested-relation-where
  // quirks that can silently drop rows when joining through a relation filter.
  const postedEntries = await prisma.journalEntry.findMany({
    where: {
      status: "POSTED",
      ...(asOfDate ? { date: { lte: asOfDate } } : {})
    },
    select: { id: true }
  });
  const postedIds = postedEntries.map(e => e.id);

  // Step 2 — sum debit/credit per account using a direct IN filter (reliable).
  const lines = await prisma.journalLine.groupBy({
    by: ['accountId'],
    where: {
      journalEntryId: { in: postedIds }   // no nested relation — guaranteed to match
    },
    _sum: {
      debit: true,
      credit: true
    }
  });

  const balances: AccountBalance[] = accounts.map(acc => {
    const lineSums = lines.find(l => l.accountId === acc.id)?._sum || { debit: 0, credit: 0 };
    const debit = Number(lineSums.debit) || 0;
    const credit = Number(lineSums.credit) || 0;
    
    // Normal balances:
    // ASSET, EXPENSE -> Debit balance
    // LIABILITY, EQUITY, REVENUE -> Credit balance
    let netBalance = 0;
    if (["ASSET", "EXPENSE"].includes(acc.type)) {
      netBalance = debit - credit;
    } else {
      netBalance = credit - debit;
    }

    return {
      id: acc.id,
      accountNumber: acc.accountNumber,
      name: acc.name,
      type: acc.type,
      subType: acc.subType,
      parentId: acc.parentId,
      totalDebit: debit,
      totalCredit: credit,
      netBalance
    };
  });

  // Filter out zero balance accounts for the trial balance
  return balances.filter(b => Math.abs(b.totalDebit) > 0 || Math.abs(b.totalCredit) > 0);
}

export async function getProfitAndLoss(startDateRaw?: Date | string, endDateRaw?: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let startDate: Date | undefined;
  if (startDateRaw) {
    startDate = getUaeStartOfDay(startDateRaw);
  }

  let endDate: Date | undefined;
  if (endDateRaw) {
    endDate = getUaeEndOfDay(endDateRaw);
  }

  // Fetch INCOME/REVENUE and EXPENSE accounts (handle both type spellings)
  const accounts = await prisma.ledgerAccount.findMany({
    where: { type: { in: ["INCOME", "REVENUE", "EXPENSE"] } },
    orderBy: { accountNumber: 'asc' }
  });

  // Step 1 — posted entry IDs in date range
  const postedPLEntries = await prisma.journalEntry.findMany({
    where: {
      status: "POSTED",
      ...(startDate || endDate ? {
        date: {
          ...(startDate ? { gte: startDate } : {}),
          ...(endDate   ? { lte: endDate }   : {})
        }
      } : {})
    },
    select: { id: true }
  });
  const postedPLIds = postedPLEntries.map(e => e.id);

  // Step 2 — sum lines for those entries only
  const lines = await prisma.journalLine.groupBy({
    by: ['accountId'],
    where: { journalEntryId: { in: postedPLIds } },
    _sum: { debit: true, credit: true }
  });

  const balances = accounts.map(acc => {
    const lineSums = lines.find(l => l.accountId === acc.id)?._sum || { debit: 0, credit: 0 };
    const totalDebit  = Number(lineSums.debit)  || 0;
    const totalCredit = Number(lineSums.credit) || 0;

    // INCOME / REVENUE: normal credit balance → CR minus DR
    // EXPENSE:          normal debit balance  → DR minus CR
    const isIncome = ["INCOME", "REVENUE"].includes(acc.type);
    const netBalance = isIncome ? totalCredit - totalDebit : totalDebit - totalCredit;

    return { ...acc, totalDebit, totalCredit, netBalance };
  });

  const incomeAccounts   = balances.filter(b => ["INCOME", "REVENUE"].includes(b.type));
  const expenseAccounts  = balances.filter(b => b.type === "EXPENSE");
  const cogs             = expenseAccounts.filter(b => b.subType === "COGS");
  const operatingExpenses = expenseAccounts.filter(b => b.subType !== "COGS");

  const totalIncome           = incomeAccounts.reduce((sum, b) => sum + b.netBalance, 0);
  const totalCogs             = cogs.reduce((sum, b) => sum + b.netBalance, 0);
  const grossProfit           = totalIncome - totalCogs;
  const totalOperatingExpenses = operatingExpenses.reduce((sum, b) => sum + b.netBalance, 0);
  const netProfit             = grossProfit - totalOperatingExpenses;

  return {
    // New canonical keys
    incomeAccounts,
    expenseAccounts,
    cogs,
    operatingExpenses,
    totalIncome,
    totalCogs,
    grossProfit,
    totalOperatingExpenses,
    netProfit,
    // Legacy aliases so existing UI pages don't break
    revenues:     incomeAccounts,
    totalRevenue: totalIncome,
    expenses:     operatingExpenses,
    totalExpenses: totalOperatingExpenses,
  };
}

export async function getBalanceSheet(startDateRaw?: Date | string, endDateRaw?: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const trialBalance = await getTrialBalance(startDateRaw, endDateRaw);
  
  const assets = trialBalance.filter(b => b.type === "ASSET");
  const liabilities = trialBalance.filter(b => b.type === "LIABILITY");
  const equities = trialBalance.filter(b => b.type === "EQUITY");

  let asOfDate: Date | undefined;
  if (endDateRaw) {
    asOfDate = getUaeEndOfDay(endDateRaw);
  } else if (startDateRaw) {
    asOfDate = getUaeEndOfDay(startDateRaw);
  }

  // Calculate Net Profit to add to Retained Earnings
  const pnl = await getProfitAndLoss(undefined, asOfDate);

  const totalAssets = assets.reduce((sum, b) => sum + b.netBalance, 0);
  const totalLiabilities = liabilities.reduce((sum, b) => sum + b.netBalance, 0);
  const totalEquity = equities.reduce((sum, b) => sum + b.netBalance, 0) + pnl.netProfit;

  return {
    assets,
    liabilities,
    equities,
    totalAssets,
    totalLiabilities,
    totalEquity,
    netProfit: pnl.netProfit
  };
}

export type SubledgerTransaction = {
  id: string;
  date: Date;
  reference: string | null;
  description: string;
  debit: number;
  credit: number;
  runningBalance: number;
};

export async function getSubledgerTransactions(accountId: string, startDateRaw?: Date | string, endDateRaw?: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let startDate: Date | undefined;
  if (startDateRaw) {
    startDate = getUaeStartOfDay(startDateRaw);
  }

  let endDate: Date | undefined;
  if (endDateRaw) {
    endDate = getUaeEndOfDay(endDateRaw);
  }

  const account = await prisma.ledgerAccount.findUnique({ where: { id: accountId } });
  if (!account) return { account: null, openingBalance: 0, transactions: [] };

  // Calculate opening balance (all posted transactions before startDate)
  let openingBalance = 0;
  if (startDate) {
    const obLines = await prisma.journalLine.aggregate({
      where: {
        accountId,
        journalEntry: {
          status: "POSTED",
          date: { lt: startDate }
        }
      },
      _sum: {
        debit: true,
        credit: true
      }
    });
    
    const obDebit = Number(obLines._sum.debit) || 0;
    const obCredit = Number(obLines._sum.credit) || 0;
    openingBalance = ["ASSET", "EXPENSE"].includes(account.type) ? (obDebit - obCredit) : (obCredit - obDebit);
  }

  // Fetch transactions within the period
  const lines = await prisma.journalLine.findMany({
    where: {
      accountId,
      journalEntry: {
        status: "POSTED",
        ...(startDate || endDate ? {
          date: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDate ? { lte: endDate } : {})
          }
        } : {})
      }
    },
    include: {
      journalEntry: true
    },
    orderBy: {
      journalEntry: {
        date: 'asc'
      }
    }
  });

  let runningBalance = openingBalance;
  const transactions: SubledgerTransaction[] = lines.map(line => {
    const debit = line.debit;
    const credit = line.credit;
    
    if (["ASSET", "EXPENSE"].includes(account.type)) {
      runningBalance += (debit - credit);
    } else {
      runningBalance += (credit - debit);
    }

    return {
      id: line.id,
      date: line.journalEntry.date,
      reference: line.journalEntry.reference,
      description: line.journalEntry.description,
      debit,
      credit,
      runningBalance
    };
  });

  return { account, openingBalance, transactions };
}

export type SubledgerSummaryItem = {
  id: string;
  accountNumber: string;
  name: string;
  type: string;
  subType: string | null;
  openingBalance: number;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  parentCode?: string;
  parentName?: string;
};

export async function getSubledgerSummary(startDateRaw?: Date | string, endDateRaw?: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let startDate: Date | undefined;
  if (startDateRaw) {
    startDate = getUaeStartOfDay(startDateRaw);
  }

  let endDate: Date | undefined;
  if (endDateRaw) {
    endDate = getUaeEndOfDay(endDateRaw);
  }

  const accounts = await prisma.ledgerAccount.findMany({
    where: { isControlAccount: false },
    include: { parent: true },
    orderBy: { createdAt: 'desc' }
  });

  // Fetch opening balances (all before startDate)
  let openingBalances: any[] = [];
  if (startDate) {
    const ob = await prisma.journalLine.groupBy({
      by: ['accountId'],
      where: {
        journalEntry: {
          status: "POSTED",
          date: { lt: startDate }
        }
      },
      _sum: { debit: true, credit: true }
    });
    openingBalances = ob as any[];
  }

  // Fetch movement during the period
  const movement = await prisma.journalLine.groupBy({
    by: ['accountId'],
    where: {
      journalEntry: {
        status: "POSTED",
        ...(startDate || endDate ? {
          date: {
            ...(startDate ? { gte: startDate } : {}),
            ...(endDate ? { lte: endDate } : {})
          }
        } : {})
      }
    },
    _sum: { debit: true, credit: true }
  });

  const summary: SubledgerSummaryItem[] = accounts.map(acc => {
    const obSum = openingBalances.find(ob => ob.accountId === acc.id)?._sum || { debit: 0, credit: 0 };
    const movSum = movement.find(m => m.accountId === acc.id)?._sum || { debit: 0, credit: 0 };
    
    const isDebitNormal = ["ASSET", "EXPENSE"].includes(acc.type);
    
    const obDebit = Number(obSum.debit) || 0;
    const obCredit = Number(obSum.credit) || 0;
    const openingBalance = isDebitNormal ? (obDebit - obCredit) : (obCredit - obDebit);
    
    const totalDebit = Number(movSum.debit) || 0;
    const totalCredit = Number(movSum.credit) || 0;
    
    const netMovement = isDebitNormal ? (totalDebit - totalCredit) : (totalCredit - totalDebit);
    const closingBalance = openingBalance + netMovement;

    return {
      id: acc.id,
      accountNumber: acc.accountNumber,
      name: acc.name,
      type: acc.type,
      subType: acc.subType,
      openingBalance,
      totalDebit,
      totalCredit,
      closingBalance,
      parentCode: acc.parent?.accountNumber,
      parentName: acc.parent?.name
    };
  });

  return summary;
}

export async function getArAgingReport(startDateRaw?: Date | string, endDateRaw?: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let asOfDateRaw = endDateRaw || startDateRaw;
  const today = asOfDateRaw ? getUaeEndOfDay(asOfDateRaw) : getUaeEndOfDay(new Date());
  

  const invoices = await prisma.invoice.findMany({
    where: { status: { notIn: ["DRAFT", "PAID"] } },
    include: {
      jobOrder: {
        include: {
          quotation: { include: { enquiry: { include: { client: { select: { id: true, name: true } } } } } }
        }
      },
      quotation: {
        include: { enquiry: { include: { client: { select: { id: true, name: true } } } } }
      },
      deliveryOrder: {
        include: {
          jobOrder: {
            include: {
              quotation: { include: { enquiry: { include: { client: { select: { id: true, name: true } } } } } }
            }
          }
        }
      }
    },
    orderBy: { issuedAt: "desc" }
  });

  const outstanding = invoices.filter(inv => inv.amountPaid < inv.amount - 0.01);

  const details = outstanding.map(inv => {
    const balance = inv.amount - inv.amountPaid;

    // Walk all chains — snapshot field first, then every relation path
    const clientName =
      inv.clientName ||
      inv.jobOrder?.quotation?.enquiry?.client?.name ||
      inv.quotation?.enquiry?.client?.name ||
      inv.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.name ||
      "Unknown";

    // daysOutstanding = today - dueDate (fallback to issuedAt)
    const referenceDate = inv.dueDate || inv.issuedAt;
    const daysOutstanding = Math.floor(
      (today.getTime() - new Date(referenceDate).getTime()) / (1000 * 3600 * 24)
    );

    // Bucket: Current 0-30 | Overdue 31-60 | Overdue 61-90 | Overdue 90+
    let bucket: string;
    if (daysOutstanding <= 30)      bucket = "Current (0-30)";
    else if (daysOutstanding <= 60) bucket = "Overdue 31-60";
    else if (daysOutstanding <= 90) bucket = "Overdue 61-90";
    else                            bucket = "Overdue 90+";

    return {
      invoiceNumber:   inv.invoiceNumber,
      clientName,
      issuedAt:        inv.issuedAt,
      dueDate:         inv.dueDate,
      amount:          inv.amount,
      amountPaid:      inv.amountPaid,
      balance,
      daysOutstanding,
      bucket,
    };
  });

  // Summary totals per bucket
  const summary: Record<string, number> = {
    "Current (0-30)": 0,
    "Overdue 31-60":  0,
    "Overdue 61-90":  0,
    "Overdue 90+":    0,
    "Total":          0,
  };

  details.forEach(d => {
    summary[d.bucket]  += d.balance;
    summary["Total"]   += d.balance;
  });

  return { details, summary };
}

// Legacy alias so existing callers using getARAgingReport still work
export const getARAgingReport = getArAgingReport;

export async function getApAgingReport(startDateRaw?: Date | string, endDateRaw?: Date | string) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  let asOfDateRaw = endDateRaw || startDateRaw;
  const today = asOfDateRaw ? getUaeEndOfDay(asOfDateRaw) : getUaeEndOfDay(new Date());

  const bills = await prisma.vendorBill.findMany({
    where: { status: { notIn: ["DRAFT", "PAID"] } },
    include: { supplier: { select: { id: true, name: true } } },
    orderBy: { date: "desc" }
  });

  const outstanding = bills.filter(b => b.amountPaid < b.amount - 0.01);

  const details = outstanding.map(b => {
    const balance = b.amount - b.amountPaid;
    const vendorName = b.supplier?.name || "Unknown Supplier";
    const referenceDate = b.dueDate || b.date;
    const daysOutstanding = Math.floor(
      (today.getTime() - new Date(referenceDate).getTime()) / (1000 * 3600 * 24)
    );

    let bucket: string;
    if (daysOutstanding <= 30)      bucket = "Current (0-30)";
    else if (daysOutstanding <= 60) bucket = "Overdue 31-60";
    else if (daysOutstanding <= 90) bucket = "Overdue 61-90";
    else                            bucket = "Overdue 90+";

    return {
      billNumber: b.billNumber,
      vendorName,
      supplierName: vendorName,
      issueDate: b.date,
      dueDate: b.dueDate,
      amount: b.amount,
      amountPaid: b.amountPaid,
      balance,
      daysOutstanding,
      bucket,
    };
  });

  const summary: Record<string, number> = {
    "Current (0-30)": 0,
    "Overdue 31-60":  0,
    "Overdue 61-90":  0,
    "Overdue 90+":    0,
    "Total":          0,
  };

  details.forEach(d => {
    summary[d.bucket] += d.balance;
    summary["Total"]  += d.balance;
  });

  return { details, summary, data: details, totals: summary };
}

export const getAPAgingReport = getApAgingReport;

export async function getVatReturn(startDateRaw: Date | string, endDateRaw: Date | string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const startDate = getUaeStartOfDay(startDateRaw);

  const endDate = getUaeEndOfDay(endDateRaw);

  const periodFilter = {
    journalEntry: {
      status: "POSTED" as const,
      date: { gte: startDate, lte: endDate }
    }
  };

  // ── Output VAT: CR balance on ALL accounts under the 2909 group ───────────
  // Uses accountNumber prefix so both the parent (2909) and every child
  // (29090001, etc.) are included — avoids the bug where lines posted to the
  // child were invisible when querying only the parent's id.
  const vatPayableAccIds = (await prisma.ledgerAccount.findMany({
    where: { accountNumber: { startsWith: "2909" } },
    select: { id: true }
  })).map(a => a.id);

  const outputVatLines = vatPayableAccIds.length > 0
    ? await prisma.journalLine.aggregate({
        where: { accountId: { in: vatPayableAccIds }, ...periodFilter },
        _sum: { credit: true, debit: true }
      })
    : null;

  // Output VAT = net credit balance across the whole VAT Payable group
  const outputVat = outputVatLines
    ? (Number(outputVatLines._sum.credit) || 0) - (Number(outputVatLines._sum.debit) || 0)
    : 0;

  // ── Input VAT: DR balance on ALL accounts under the 1208 group ────────────
  // 1208x is the dedicated VAT RECEIVABLE (INPUT VAT) account group.
  const vatReceivableAccIds = (await prisma.ledgerAccount.findMany({
    where: { accountNumber: { startsWith: "1208" } },
    select: { id: true }
  })).map(a => a.id);

  const inputVatLines = vatReceivableAccIds.length > 0
    ? await prisma.journalLine.aggregate({
        where: { accountId: { in: vatReceivableAccIds }, ...periodFilter },
        _sum: { debit: true, credit: true }
      })
    : null;

  // Input VAT = net debit balance across the whole VAT Receivable group
  const inputVat = inputVatLines
    ? (Number(inputVatLines._sum.debit) || 0) - (Number(inputVatLines._sum.credit) || 0)
    : 0;

  return {
    period:      { startDate, endDate },
    outputVat,   // what you owe to FTA
    inputVat,    // what you can reclaim
    netVatDue:   outputVat - inputVat, // positive = pay FTA, negative = refund
  };
}

// Legacy alias so existing callers using getVatReturnReport still work
export const getVatReturnReport = getVatReturn;

/* ─── Ledger Drill-Down ─────────────────────────────────────────────────── */

export type LedgerDrillDownLine = {
  id: string;
  date: Date;
  reference: string | null;
  narration: string;
  source: "invoice" | "bill" | "manual" | "receipt" | "payment";
  sourceId: string | null;
  sourceNumber: string | null;
  debit: number;
  credit: number;
  balance: number;
};

export type LedgerDrillDownResult = {
  accountCode: string;
  accountName: string;
  accountType: string;
  openingBalance: number;
  lines: LedgerDrillDownLine[];
  closingBalance: number;
  totalDebit: number;
  totalCredit: number;
  priorCount?: number;
  futureCount?: number;
};

export type LedgerAccountOption = {
  id: string;
  accountNumber: string;
  name: string;
  type: string;
};

export async function getLedgerAccountsForReport(): Promise<LedgerAccountOption[]> {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  return await prisma.ledgerAccount.findMany({
    where: { isActive: true },
    select: { id: true, accountNumber: true, name: true, type: true },
    orderBy: { accountNumber: "asc" }
  });
}

export async function getLedgerDrillDown(
  accountCode: string,
  fromRaw?: string,
  toRaw?: string
): Promise<LedgerDrillDownResult | null> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const account = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: accountCode }
  });
  if (!account) return null;

  let fromDate: Date | undefined;
  if (fromRaw) {
    fromDate = getUaeStartOfDay(fromRaw);
  }
  let toDate: Date | undefined;
  if (toRaw) {
    toDate = getUaeEndOfDay(toRaw);
  }

  const isDebitNormal = ["ASSET", "EXPENSE"].includes(account.type);

  // Opening balance = all POSTED lines before fromDate
  let openingBalance = 0;
  let priorCount = 0;
  if (fromDate) {
    const ob = await prisma.journalLine.aggregate({
      where: {
        accountId: account.id,
        journalEntry: { status: "POSTED", date: { lt: fromDate } }
      },
      _sum: { debit: true, credit: true },
      _count: { id: true }
    });
    const obD = Number(ob._sum.debit) || 0;
    const obC = Number(ob._sum.credit) || 0;
    openingBalance = isDebitNormal ? obD - obC : obC - obD;
    priorCount = ob._count.id || 0;
  }

  let futureCount = 0;
  if (toDate) {
    futureCount = await prisma.journalLine.count({
      where: {
        accountId: account.id,
        journalEntry: { status: "POSTED", date: { gt: toDate } }
      }
    });
  }

  // Lines in period
  const rawLines = await prisma.journalLine.findMany({
    where: {
      accountId: account.id,
      journalEntry: {
        status: "POSTED",
        ...(fromDate || toDate
          ? {
              date: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {})
              }
            }
          : {})
      }
    },
    include: {
      journalEntry: true
    },
    orderBy: { journalEntry: { date: "asc" } }
  });

  // For invoice/bill number lookups — batch fetch
  const invoiceIds = Array.from(new Set(
    rawLines.flatMap(l => l.invoiceId ? [l.invoiceId] : [])
  ));
  const billIds = Array.from(new Set(
    rawLines.flatMap(l => l.billId ? [l.billId] : [])
  ));

  const [invoices, bills] = await Promise.all([
    invoiceIds.length > 0
      ? prisma.invoice.findMany({ where: { id: { in: invoiceIds } }, select: { id: true, invoiceNumber: true } })
      : [],
    billIds.length > 0
      ? prisma.vendorBill.findMany({ where: { id: { in: billIds } }, select: { id: true, billNumber: true } })
      : []
  ]);

  const invoiceMap = new Map(invoices.map(i => [i.id, i.invoiceNumber]));
  const billMap = new Map(bills.map(b => [b.id, b.billNumber]));

  let runningBalance = openingBalance;
  const lines: LedgerDrillDownLine[] = rawLines.map(l => {
    const debit = Number(l.debit) || 0;
    const credit = Number(l.credit) || 0;
    if (isDebitNormal) {
      runningBalance += debit - credit;
    } else {
      runningBalance += credit - debit;
    }

    let source: "invoice" | "bill" | "manual" | "receipt" | "payment" = "manual";
    let sourceId: string | null = null;
    let sourceNumber: string | null = null;

    if (l.invoiceId) {
      source = "invoice";
      sourceId = l.invoiceId;
      sourceNumber = invoiceMap.get(l.invoiceId) ?? null;
    } else if (l.billId) {
      source = "bill";
      sourceId = l.billId;
      sourceNumber = billMap.get(l.billId) ?? null;
    } else if (
      l.journalEntry.sourceType === "PAYMENT" ||
      (l.journalEntry.reference && (l.journalEntry.reference.startsWith("RCPT") || l.journalEntry.reference.startsWith("REC-"))) ||
      (l.journalEntry.description && l.journalEntry.description.toLowerCase().includes("receipt"))
    ) {
      source = "receipt";
      sourceId = l.journalEntry.sourceId ?? null;
      sourceNumber = l.journalEntry.reference;
    } else if (
      (l.journalEntry.reference && (l.journalEntry.reference.startsWith("VPAY") || l.journalEntry.reference.startsWith("PAY-"))) ||
      (l.journalEntry.description && l.journalEntry.description.toLowerCase().includes("payment"))
    ) {
      source = "payment";
      sourceId = l.journalEntry.sourceId ?? null;
      sourceNumber = l.journalEntry.reference;
    }

    return {
      id: l.id,
      date: l.journalEntry.date,
      reference: l.journalEntry.reference,
      narration: l.journalEntry.description,
      source,
      sourceId,
      sourceNumber,
      debit,
      credit,
      balance: runningBalance
    };
  });

  const totalDebit = lines.reduce((acc, line) => acc + line.debit, 0);
  const totalCredit = lines.reduce((acc, line) => acc + line.credit, 0);

  return {
    accountCode: account.accountNumber,
    accountName: account.name,
    accountType: account.type,
    openingBalance,
    lines,
    closingBalance: runningBalance,
    totalDebit,
    totalCredit,
    priorCount,
    futureCount
  };
}

export type ConsolidatedLedgerResult = {
  accounts: LedgerDrillDownResult[];
  grandTotalDebit: number;
  grandTotalCredit: number;
  totalAccountsCount: number;
};

export async function getAllActiveLedgersDrillDown(
  fromRaw?: string,
  toRaw?: string
): Promise<ConsolidatedLedgerResult> {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  const accounts = await prisma.ledgerAccount.findMany({
    where: { isActive: true },
    orderBy: { accountNumber: "asc" }
  });

  let fromDate: Date | undefined;
  if (fromRaw) {
    fromDate = getUaeStartOfDay(fromRaw);
  }
  let toDate: Date | undefined;
  if (toRaw) {
    toDate = getUaeEndOfDay(toRaw);
  }

  // Pre-fetch all posted journal lines for the period across all active accounts
  const rawLines = await prisma.journalLine.findMany({
    where: {
      journalEntry: {
        status: "POSTED",
        ...(fromDate || toDate
          ? {
              date: {
                ...(fromDate ? { gte: fromDate } : {}),
                ...(toDate ? { lte: toDate } : {})
              }
            }
          : {})
      }
    },
    include: {
      journalEntry: true
    },
    orderBy: { journalEntry: { date: "asc" } }
  });

  // Calculate opening balances across all accounts if fromDate is provided
  const openingAggs = fromDate
    ? await prisma.journalLine.groupBy({
        by: ["accountId"],
        where: {
          journalEntry: { status: "POSTED", date: { lt: fromDate } }
        },
        _sum: { debit: true, credit: true }
      })
    : [];

  const openingMap = new Map<string, { debit: number; credit: number }>();
  for (const ag of openingAggs) {
    openingMap.set(ag.accountId, {
      debit: Number(ag._sum.debit) || 0,
      credit: Number(ag._sum.credit) || 0
    });
  }

  // Batch invoice and bill lookups
  const invoiceIds = Array.from(new Set(rawLines.flatMap(l => (l.invoiceId ? [l.invoiceId] : []))));
  const billIds = Array.from(new Set(rawLines.flatMap(l => (l.billId ? [l.billId] : []))));

  const [invoices, bills] = await Promise.all([
    invoiceIds.length > 0
      ? prisma.invoice.findMany({ where: { id: { in: invoiceIds } }, select: { id: true, invoiceNumber: true } })
      : [],
    billIds.length > 0
      ? prisma.vendorBill.findMany({ where: { id: { in: billIds } }, select: { id: true, billNumber: true } })
      : []
  ]);

  const invoiceMap = new Map(invoices.map(i => [i.id, i.invoiceNumber]));
  const billMap = new Map(bills.map(b => [b.id, b.billNumber]));

  // Group lines by accountId
  const linesByAccount = new Map<string, typeof rawLines>();
  for (const l of rawLines) {
    if (!linesByAccount.has(l.accountId)) {
      linesByAccount.set(l.accountId, []);
    }
    linesByAccount.get(l.accountId)!.push(l);
  }

  const resultAccounts: LedgerDrillDownResult[] = [];
  let grandTotalDebit = 0;
  let grandTotalCredit = 0;

  for (const acc of accounts) {
    const isDebitNormal = ["ASSET", "EXPENSE"].includes(acc.type);
    const obData = openingMap.get(acc.id) || { debit: 0, credit: 0 };
    const openingBalance = isDebitNormal ? obData.debit - obData.credit : obData.credit - obData.debit;

    const accRawLines = linesByAccount.get(acc.id) || [];

    // Filter: Include ONLY accounts with movement or non-zero opening balance
    if (openingBalance === 0 && accRawLines.length === 0) {
      continue;
    }

    let runningBalance = openingBalance;
    const lines: LedgerDrillDownLine[] = accRawLines.map(l => {
      const debit = Number(l.debit) || 0;
      const credit = Number(l.credit) || 0;
      if (isDebitNormal) {
        runningBalance += debit - credit;
      } else {
        runningBalance += credit - debit;
      }

      let source: "invoice" | "bill" | "manual" | "receipt" | "payment" = "manual";
      let sourceId: string | null = null;
      let sourceNumber: string | null = null;

      if (l.invoiceId) {
        source = "invoice";
        sourceId = l.invoiceId;
        sourceNumber = invoiceMap.get(l.invoiceId) ?? null;
      } else if (l.billId) {
        source = "bill";
        sourceId = l.billId;
        sourceNumber = billMap.get(l.billId) ?? null;
      } else if (
        l.journalEntry.sourceType === "PAYMENT" ||
        (l.journalEntry.reference && (l.journalEntry.reference.startsWith("RCPT") || l.journalEntry.reference.startsWith("REC-"))) ||
        (l.journalEntry.description && l.journalEntry.description.toLowerCase().includes("receipt"))
      ) {
        source = "receipt";
        sourceId = l.journalEntry.sourceId ?? null;
        sourceNumber = l.journalEntry.reference;
      } else if (
        (l.journalEntry.reference && (l.journalEntry.reference.startsWith("VPAY") || l.journalEntry.reference.startsWith("PAY-"))) ||
        (l.journalEntry.description && l.journalEntry.description.toLowerCase().includes("payment"))
      ) {
        source = "payment";
        sourceId = l.journalEntry.sourceId ?? null;
        sourceNumber = l.journalEntry.reference;
      }

      return {
        id: l.id,
        date: l.journalEntry.date,
        reference: l.journalEntry.reference,
        narration: l.journalEntry.description,
        source,
        sourceId,
        sourceNumber,
        debit,
        credit,
        balance: runningBalance
      };
    });

    const totalDebit = lines.reduce((acc, line) => acc + line.debit, 0);
    const totalCredit = lines.reduce((acc, line) => acc + line.credit, 0);

    grandTotalDebit += totalDebit;
    grandTotalCredit += totalCredit;

    resultAccounts.push({
      accountCode: acc.accountNumber,
      accountName: acc.name,
      accountType: acc.type,
      openingBalance,
      lines,
      closingBalance: runningBalance,
      totalDebit,
      totalCredit
    });
  }

  return {
    accounts: resultAccounts,
    grandTotalDebit,
    grandTotalCredit,
    totalAccountsCount: resultAccounts.length
  };
}

