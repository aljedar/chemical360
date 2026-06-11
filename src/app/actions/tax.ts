"use server"

import { prisma } from "@/lib/prisma"

export type VATReturnData = {
  periodStart: Date;
  periodEnd: Date;
  sales: {
    amount: number;
    vat: number;
  };
  purchases: {
    amount: number;
    vat: number;
  };
  netVatDue: number;
}

export async function generateVATReturn(startDate: Date, endDate: Date): Promise<VATReturnData> {
  // 1. Fetch all Journal Lines in the given period
  const lines = await prisma.journalLine.findMany({
    where: {
      journalEntry: {
        date: {
          gte: startDate,
          lte: endDate,
        },
        status: "POSTED"
      }
    },
    include: {
      account: true
    }
  });

  let salesAmount = 0;
  let salesVat = 0;
  let purchasesAmount = 0;
  let purchasesVat = 0;

  for (const line of lines) {
    // VAT Account (typically 29090001 or name contains VAT)
    // In our seed, it was 2100. We will match "VAT" in name or code starting with 2909
    const isVatAccount = line.account.name.toUpperCase().includes("VAT") || line.account.accountNumber === "29090001" || line.account.accountNumber === "2100";
    
    // Revenue Accounts (Code starting with 4)
    const isRevenue = line.account.accountNumber.startsWith("4");
    
    // Expense / Cost of Sales (Code starting with 5 or 6)
    const isExpense = line.account.accountNumber.startsWith("5") || line.account.accountNumber.startsWith("6");

    if (isVatAccount) {
      // Credit to VAT = Output VAT (from Sales)
      if (line.credit > 0) salesVat += line.credit;
      // Debit to VAT = Input VAT (from Purchases)
      if (line.debit > 0) purchasesVat += line.debit;
    }

    if (isRevenue) {
      // Credit to Revenue = Sales Amount
      if (line.credit > 0) salesAmount += line.credit;
      // Subtract debit (sales returns)
      if (line.debit > 0) salesAmount -= line.debit;
    }

    if (isExpense) {
      // Debit to Expense = Purchase Amount
      if (line.debit > 0) purchasesAmount += line.debit;
      // Subtract credit (expense returns)
      if (line.credit > 0) purchasesAmount -= line.credit;
    }
  }

  return {
    periodStart: startDate,
    periodEnd: endDate,
    sales: {
      amount: salesAmount,
      vat: salesVat
    },
    purchases: {
      amount: purchasesAmount,
      vat: purchasesVat
    },
    netVatDue: salesVat - purchasesVat
  };
}
