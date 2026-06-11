"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function createLedgerAccount(data: {
  accountNumber: string;
  name: string;
  type: string;
  subType?: string;
  isActive?: boolean;
}) {
  try {
    const existing = await prisma.ledgerAccount.findUnique({
      where: { accountNumber: data.accountNumber }
    });

    if (existing) {
      throw new Error(`Account number ${data.accountNumber} already exists`);
    }

    const account = await prisma.ledgerAccount.create({
      data: {
        accountNumber: data.accountNumber,
        name: data.name,
        type: data.type,
        subType: data.subType || null,
        isActive: data.isActive !== false,
      }
    });

    revalidatePath("/dashboard/accounts/chart");
    return { success: true, account };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function seedChartOfAccounts(accounts: any[]) {
  // Bulk import via CSV
  try {
    const created = await prisma.$transaction(
      accounts.map((acc) => 
        prisma.ledgerAccount.upsert({
          where: { accountNumber: acc.accountNumber },
          update: {
            name: acc.name,
            type: acc.type,
            subType: acc.subType,
          },
          create: {
            accountNumber: acc.accountNumber,
            name: acc.name,
            type: acc.type,
            subType: acc.subType,
          }
        })
      )
    );
    
    revalidatePath("/dashboard/accounts/chart");
    return { success: true, count: created.length };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
