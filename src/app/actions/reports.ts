"use server"

import { prisma } from "@/lib/prisma"

export type AccountBalance = {
  id: string;
  accountNumber: string;
  name: string;
  type: string;
  subType: string | null;
  totalDebit: number;
  totalCredit: number;
  netBalance: number;
};

export async function getTrialBalance(asOfDateRaw?: Date | string) {
  let asOfDate: Date | undefined;
  if (asOfDateRaw) {
    asOfDate = new Date(asOfDateRaw);
    asOfDate.setUTCHours(23, 59, 59, 999);
  }

  // Fetch all accounts
  const accounts = await prisma.ledgerAccount.findMany({
    orderBy: { accountNumber: 'asc' }
  });

  // Fetch all posted journal lines up to the date
  const lines = await prisma.journalLine.groupBy({
    by: ['accountId'],
    where: {
      journalEntry: {
        status: "POSTED",
        ...(asOfDate ? { date: { lte: asOfDate } } : {})
      }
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
      totalDebit: debit,
      totalCredit: credit,
      netBalance
    };
  });

  // Filter out zero balance accounts for the trial balance
  return balances.filter(b => Math.abs(b.totalDebit) > 0 || Math.abs(b.totalCredit) > 0);
}

export async function getProfitAndLoss(startDateRaw?: Date | string, endDateRaw?: Date | string) {
  let startDate: Date | undefined;
  if (startDateRaw) {
    startDate = new Date(startDateRaw);
    startDate.setUTCHours(0, 0, 0, 0);
  }
  
  let endDate: Date | undefined;
  if (endDateRaw) {
    endDate = new Date(endDateRaw);
    endDate.setUTCHours(23, 59, 59, 999);
  }

  // Fetch only REVENUE and EXPENSE accounts
  const accounts = await prisma.ledgerAccount.findMany({
    where: { type: { in: ["REVENUE", "EXPENSE"] } },
    orderBy: { accountNumber: 'asc' }
  });

  const lines = await prisma.journalLine.groupBy({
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

  const balances = accounts.map(acc => {
    const lineSums = lines.find(l => l.accountId === acc.id)?._sum || { debit: 0, credit: 0 };
    const debit = Number(lineSums.debit) || 0;
    const credit = Number(lineSums.credit) || 0;
    
    // Normal balances: EXPENSE -> Debit, REVENUE -> Credit
    let netBalance = acc.type === "EXPENSE" ? debit - credit : credit - debit;

    return { ...acc, totalDebit: debit, totalCredit: credit, netBalance };
  });

  const revenues = balances.filter(b => b.type === "REVENUE");
  const expenses = balances.filter(b => b.type === "EXPENSE");
  const cogs = expenses.filter(b => b.subType === "COGS");
  const operatingExpenses = expenses.filter(b => b.subType !== "COGS");

  const totalRevenue = revenues.reduce((sum, b) => sum + b.netBalance, 0);
  const totalCogs = cogs.reduce((sum, b) => sum + b.netBalance, 0);
  const grossProfit = totalRevenue - totalCogs;
  
  const totalOperatingExpenses = operatingExpenses.reduce((sum, b) => sum + b.netBalance, 0);
  const netProfit = grossProfit - totalOperatingExpenses;

  return {
    revenues,
    cogs,
    operatingExpenses,
    totalRevenue,
    totalCogs,
    grossProfit,
    totalOperatingExpenses,
    netProfit
  };
}

export async function getBalanceSheet(asOfDate?: Date | string) {
  const trialBalance = await getTrialBalance(asOfDate);
  
  const assets = trialBalance.filter(b => b.type === "ASSET");
  const liabilities = trialBalance.filter(b => b.type === "LIABILITY");
  const equities = trialBalance.filter(b => b.type === "EQUITY");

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
  let startDate: Date | undefined;
  if (startDateRaw) {
    startDate = new Date(startDateRaw);
    startDate.setUTCHours(0, 0, 0, 0); // Start of UTC day
  }

  let endDate: Date | undefined;
  if (endDateRaw) {
    endDate = new Date(endDateRaw);
    endDate.setUTCHours(23, 59, 59, 999); // End of UTC day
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
  let startDate: Date | undefined;
  if (startDateRaw) {
    startDate = new Date(startDateRaw);
    startDate.setUTCHours(0, 0, 0, 0); // Start of UTC day
  }

  let endDate: Date | undefined;
  if (endDateRaw) {
    endDate = new Date(endDateRaw);
    endDate.setUTCHours(23, 59, 59, 999); // End of UTC day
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

export async function getARAgingReport(asOfDateRaw?: Date | string) {
  let asOfDate = new Date();
  if (asOfDateRaw) {
    asOfDate = new Date(asOfDateRaw);
    asOfDate.setUTCHours(23, 59, 59, 999);
  }

  // Get all TAX invoices that were issued on or before asOfDate
  const invoices = await prisma.invoice.findMany({
    where: {
      type: "TAX",
      status: { notIn: ["DRAFT", "VOIDED"] }, // assuming OPEN, PARTIAL, PAID
      issuedAt: { lte: asOfDate }
    },
    include: {
      payments: {
        where: {
          date: { lte: asOfDate }
        }
      }
    }
  });

  const aging = invoices.map((inv: any) => {
    const totalPaid = inv.payments.reduce((sum: number, p: any) => sum + p.amount, 0);
    const balance = inv.amount - totalPaid;

    const dueDate = inv.dueDate || inv.issuedAt; // Fallback to issuedAt if no dueDate
    const daysOverdue = Math.floor((asOfDate.getTime() - dueDate.getTime()) / (1000 * 3600 * 24));

    let bucket = "Current";
    if (balance > 0) {
      if (daysOverdue > 90) bucket = "> 90 Days";
      else if (daysOverdue > 60) bucket = "61-90 Days";
      else if (daysOverdue > 30) bucket = "31-60 Days";
      else if (daysOverdue > 0) bucket = "1-30 Days";
    }

    return {
      invoiceNumber: inv.invoiceNumber,
      clientName: inv.clientName || 'Unknown',
      issuedAt: inv.issuedAt,
      dueDate: inv.dueDate,
      amount: inv.amount,
      balance,
      daysOverdue,
      bucket
    };
  }).filter(inv => inv.balance > 0);

  // Group by bucket
  const summary = {
    "Current": 0,
    "1-30 Days": 0,
    "31-60 Days": 0,
    "61-90 Days": 0,
    "> 90 Days": 0,
    Total: 0
  };

  aging.forEach(a => {
    // @ts-ignore
    summary[a.bucket] += a.balance;
    summary.Total += a.balance;
  });

  return { details: aging, summary };
}

export async function getVatReturnReport(startDateRaw: Date | string, endDateRaw: Date | string) {
  let startDate = new Date(startDateRaw);
  startDate.setUTCHours(0, 0, 0, 0);
  
  let endDate = new Date(endDateRaw);
  endDate.setUTCHours(23, 59, 59, 999);

  // Output VAT (Sales) - Typically Credit balance in 2909
  const outputVatLines = await prisma.journalLine.aggregate({
    where: {
      account: { accountNumber: "2909" }, 
      journalEntry: {
        status: "POSTED",
        date: { gte: startDate, lte: endDate }
      }
    },
    _sum: { credit: true, debit: true }
  });

  const outputVat = (Number(outputVatLines._sum.credit) || 0) - (Number(outputVatLines._sum.debit) || 0);

  // Input VAT (Purchases) - Typically Debit balance in 1209
  const inputVatLines = await prisma.journalLine.aggregate({
    where: {
      account: { accountNumber: "1209" }, 
      journalEntry: {
        status: "POSTED",
        date: { gte: startDate, lte: endDate }
      }
    },
    _sum: { debit: true, credit: true }
  });

  const inputVat = (Number(inputVatLines._sum.debit) || 0) - (Number(inputVatLines._sum.credit) || 0);

  return {
    period: { startDate, endDate },
    outputVat,
    inputVat,
    netVatPayable: outputVat - inputVat
  };
}
