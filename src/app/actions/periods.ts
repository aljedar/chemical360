"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { getServerSession } from "next-auth";
import { authOptions, requireAdmin } from "@/lib/auth";
import { logActivity } from "@/lib/services/audit-service";

export async function getAccountingPeriods() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
  await requireAdmin();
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
  const session: any = await requireAdmin();
  const newStatus = currentStatus === "OPEN" ? "CLOSED" : "OPEN";
  
  await prisma.accountingPeriod.update({
    where: { id },
    data: { status: newStatus }
  });

  // Log in AuditLog
  try {
    await logActivity({
      entityType: "AccountingPeriod",
      entityId: id,
      action: `PERIOD_${newStatus}`,
      newState: newStatus,
      userName: session.user?.name || "Admin",
      comments: `Accounting period ${id} status toggled to ${newStatus}`,
    });
  } catch (err) {
    console.error("Failed to write audit log for period toggle:", err);
  }

  revalidatePath("/dashboard/accounts/periods");
  return { success: true, newStatus };
}

export async function renamePeriod(id: string, name: string) {
  await requireAdmin();
  if (!name.trim()) throw new Error("Period name cannot be empty");

  await prisma.accountingPeriod.update({
    where: { id },
    data: { name: name.trim() }
  });

  revalidatePath("/dashboard/accounts/periods");
  return { success: true };
}
