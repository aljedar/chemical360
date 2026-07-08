"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getAccountingPeriods() {
  const periods = await prisma.accountingPeriod.findMany({
    orderBy: { startDate: 'desc' }
  });

  // Attach journal entry count for each period (entries whose date falls within the period)
  const enriched = await Promise.all(
    periods.map(async (p) => {
      const count = await prisma.journalEntry.count({
        where: {
          status: "POSTED",
          date: {
            gte: p.startDate,
            lte: p.endDate
          }
        }
      });
      return { ...p, journalCount: count };
    })
  );

  return enriched;
}

export async function createAccountingPeriod(data: {
  name: string;
  startDate: Date;
  endDate: Date;
}) {
  const period = await prisma.accountingPeriod.create({
    data: {
      name: data.name,
      startDate: data.startDate,
      endDate: data.endDate,
      status: "OPEN"
    }
  });

  revalidatePath("/dashboard/accounts/periods");
  return period;
}

export async function togglePeriodStatus(id: string, currentStatus: string) {
  const newStatus = currentStatus === "OPEN" ? "CLOSED" : "OPEN";
  
  await prisma.accountingPeriod.update({
    where: { id },
    data: { status: newStatus }
  });

  revalidatePath("/dashboard/accounts/periods");
  return { success: true, newStatus };
}

export async function renamePeriod(id: string, name: string) {
  if (!name.trim()) throw new Error("Period name cannot be empty");

  await prisma.accountingPeriod.update({
    where: { id },
    data: { name: name.trim() }
  });

  revalidatePath("/dashboard/accounts/periods");
  return { success: true };
}
