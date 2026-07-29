"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export type BankAccountSummary = {
  id: string;
  name: string;
  accountNumber: string;
  balance: number;
  lastReconciledAt?: Date | null;
  unreconciledCount: number;
}

export async function getBankAccounts(): Promise<BankAccountSummary[]> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const accounts = await prisma.ledgerAccount.findMany({
    where: {
      isActive: true,
      isControlAccount: false,
      OR: [
        { subType: { in: ["BANK", "CASH"] } },
        { accountNumber: { in: ["12030001", "1201"] } }
      ]
    },
    include: {
      journalLines: {
        include: { journalEntry: true }
      }
    }
  });

  const summaries = accounts.map(acc => {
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

  // Sort accounts so those requiring reconciliation appear FIRST at the top
  return summaries.sort((a, b) => {
    if (b.unreconciledCount !== a.unreconciledCount) {
      return b.unreconciledCount - a.unreconciledCount; // higher unreconciled items first
    }
    return a.accountNumber.localeCompare(b.accountNumber);
  });
}

export async function getUnreconciledLines(accountId: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const lines = await prisma.journalLine.findMany({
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
          },
          lines: true
        }
      }
    },
    orderBy: {
      journalEntry: { date: 'desc' }
    }
  });

  const clients = await prisma.client.findMany({ where: { isDeleted: false }, select: { id: true, name: true } });
  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, select: { id: true, name: true } });

  return lines.map(line => {
    // Find the opposing line that might have the contactId
    const opposingLine = line.journalEntry.lines.find(l => l.id !== line.id && l.contactId);
    
    let resolvedContactName = "Unknown";
    if (opposingLine?.contactId) {
      const client = clients.find(c => c.id === opposingLine.contactId);
      const supplier = suppliers.find(s => s.id === opposingLine.contactId);
      resolvedContactName = client?.name || supplier?.name || "Unknown";
    }

    return {
      ...line,
      resolvedContactName
    };
  });
}

export async function reconcileLines(lineIds: string[]) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const lines = await prisma.journalLine.findMany({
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
          },
          lines: true
        }
      }
    },
    orderBy: {
      journalEntry: { date: 'desc' }
    },
    take: 50 // Limit to recent 50 for performance
  });

  const clients = await prisma.client.findMany({ where: { isDeleted: false }, select: { id: true, name: true } });
  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, select: { id: true, name: true } });

  return lines.map(line => {
    const opposingLine = line.journalEntry.lines.find(l => l.id !== line.id && l.contactId);
    
    let resolvedContactName = "Unknown";
    if (opposingLine?.contactId) {
      const client = clients.find(c => c.id === opposingLine.contactId);
      const supplier = suppliers.find(s => s.id === opposingLine.contactId);
      resolvedContactName = client?.name || supplier?.name || "Unknown";
    }

    return {
      ...line,
      resolvedContactName
    };
  });
}
