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

export async function getTrialBalance(asOfDate?: Date) {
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

export async function getProfitAndLoss(startDate?: Date, endDate?: Date) {
  const trialBalance = await getTrialBalance(endDate);
  
  // Only interested in Income and Expenses
  const revenues = trialBalance.filter(b => b.type === "REVENUE");
  const expenses = trialBalance.filter(b => b.type === "EXPENSE");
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

export async function getBalanceSheet(asOfDate?: Date) {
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
