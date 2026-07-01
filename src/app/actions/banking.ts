"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export type BankAccountSummary = {
  id: string;
  name: string;
  accountNumber: string;
  balance: number;
  lastReconciledAt?: Date | null;
  unreconciledCount: number;
}

export async function getBankAccounts(): Promise<BankAccountSummary[]> {
  const accounts = await prisma.ledgerAccount.findMany({
    where: { subType: { in: ["BANK", "CASH", "CURRENT_ASSET"] } },
    include: {
      journalLines: {
        include: { journalEntry: true }
      }
    }
  });

  return accounts.map(acc => {
    // Calculate total balance: Since it's an Asset, Balance = Debit - Credit
    const balance = acc.journalLines.reduce((sum, line) => {
      if (line.journalEntry.status !== "POSTED") return sum;
      return sum + line.debit - line.credit;
    }, 0);

    const unreconciledCount = acc.journalLines.filter(line => line.journalEntry.status === "POSTED" && !line.isReconciled).length;

    return {
      id: acc.id,
      name: acc.name,
      accountNumber: acc.accountNumber,
      balance,
      unreconciledCount
    };
  });
}

export async function getUnreconciledLines(accountId: string) {
  return await prisma.journalLine.findMany({
    where: {
      accountId,
      isReconciled: false,
      journalEntry: { status: "POSTED" }
    },
    include: {
      journalEntry: {
        include: {
          paymentReceipt: {
            include: { invoice: true }
          },
          vendorPayment: {
            include: { bill: true }
          }
        }
      }
    },
    orderBy: {
      journalEntry: { date: 'asc' }
    }
  });
}

export async function reconcileLines(lineIds: string[]) {
  if (!lineIds.length) return { success: true };

  const lines = await prisma.journalLine.findMany({
    where: { id: { in: lineIds } },
    select: { journalEntryId: true }
  });
  
  const journalEntryIds = lines.map(l => l.journalEntryId);

  await prisma.$transaction([
    prisma.journalLine.updateMany({
      where: { id: { in: lineIds } },
      data: { isReconciled: true }
    }),
    prisma.paymentReceipt.updateMany({
      where: { journalEntryId: { in: journalEntryIds } },
      data: { chequeStatus: "CLEARED" }
    }),
    prisma.vendorPayment.updateMany({
      where: { journalEntryId: { in: journalEntryIds } },
      data: { chequeStatus: "CLEARED" }
    })
  ]);

  revalidatePath("/dashboard/accounts/banking");
  return { success: true };
}

export async function getReconciledLines(accountId: string) {
  return await prisma.journalLine.findMany({
    where: {
      accountId,
      isReconciled: true,
      journalEntry: { status: "POSTED" }
    },
    include: {
      journalEntry: {
        include: {
          paymentReceipt: {
            include: { invoice: true }
          },
          vendorPayment: {
            include: { bill: true }
          }
        }
      }
    },
    orderBy: {
      journalEntry: { date: 'desc' }
    },
    take: 50
  });
}
