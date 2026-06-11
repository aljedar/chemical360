"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function getAccountingPeriods() {
  return await prisma.accountingPeriod.findMany({
    orderBy: { startDate: 'desc' }
  });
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
