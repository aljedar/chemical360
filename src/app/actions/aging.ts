"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export type AgingBucket = "CURRENT" | "DAYS_1_30" | "DAYS_31_60" | "DAYS_61_90" | "DAYS_90_PLUS";

export type AgingEntry = {
  id: string; // Customer or Vendor name
  name: string;
  total: number;
  current: number;
  days_1_30: number;
  days_31_60: number;
  days_61_90: number;
  days_90_plus: number;
}

export async function getARAgingReport(startDateRaw?: Date | string, endDateRaw?: Date | string): Promise<{ data: AgingEntry[], totals: Omit<AgingEntry, 'id' | 'name'> }> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let asOfDateRaw = endDateRaw || startDateRaw;
  // All non-DRAFT invoices with outstanding balance — include all chains to resolve client name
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
    }
  });

  const now = asOfDateRaw ? new Date(asOfDateRaw) : new Date();
  const customerMap = new Map<string, AgingEntry>();

  invoices.forEach(inv => {
    // Walk all chains — snapshot first, then relations
    const clientName =
      inv.clientName ||
      inv.jobOrder?.quotation?.enquiry?.client?.name ||
      inv.quotation?.enquiry?.client?.name ||
      inv.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.name ||
      "Unknown Client";

    if (!customerMap.has(clientName)) {
      customerMap.set(clientName, { id: clientName, name: clientName, total: 0, current: 0, days_1_30: 0, days_31_60: 0, days_61_90: 0, days_90_plus: 0 });
    }

    const entry = customerMap.get(clientName)!;
    const balance = inv.amount - (inv.amountPaid || 0);
    if (balance <= 0) return;

    entry.total += balance;

    // Use dueDate if exists, otherwise fallback to issuedAt + 30 days
    const dueDate = inv.dueDate ? new Date(inv.dueDate) : new Date(inv.issuedAt.getTime() + 30 * 24 * 60 * 60 * 1000);
    const diffTime = now.getTime() - dueDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      entry.current += balance;
    } else if (diffDays <= 30) {
      entry.days_1_30 += balance;
    } else if (diffDays <= 60) {
      entry.days_31_60 += balance;
    } else if (diffDays <= 90) {
      entry.days_61_90 += balance;
    } else {
      entry.days_90_plus += balance;
    }
  });

  const data = Array.from(customerMap.values()).filter(e => e.total > 0);
  
  const totals = data.reduce((acc, curr) => {
    acc.total += curr.total;
    acc.current += curr.current;
    acc.days_1_30 += curr.days_1_30;
    acc.days_31_60 += curr.days_31_60;
    acc.days_61_90 += curr.days_61_90;
    acc.days_90_plus += curr.days_90_plus;
    return acc;
  }, { total: 0, current: 0, days_1_30: 0, days_31_60: 0, days_61_90: 0, days_90_plus: 0 });

  return { data, totals };
}

export async function getAPAgingReport(startDateRaw?: Date | string, endDateRaw?: Date | string): Promise<{ data: AgingEntry[], totals: Omit<AgingEntry, 'id' | 'name'> }> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  let asOfDateRaw = endDateRaw || startDateRaw;
  // Get all outstanding Vendor Bills
  const bills = await prisma.vendorBill.findMany({
    where: { status: { in: ["OPEN", "PARTIAL", "OVERDUE"] } }
  });

  const now = asOfDateRaw ? new Date(asOfDateRaw) : new Date();
  const vendorMap = new Map<string, AgingEntry>();

  bills.forEach(bill => {
    const vendorName = bill.vendorName || "Unknown Vendor";
    if (!vendorMap.has(vendorName)) {
      vendorMap.set(vendorName, { id: vendorName, name: vendorName, total: 0, current: 0, days_1_30: 0, days_31_60: 0, days_61_90: 0, days_90_plus: 0 });
    }

    const entry = vendorMap.get(vendorName)!;
    const balance = bill.amount - (bill.amountPaid || 0);
    if (balance <= 0) return;

    entry.total += balance;

    // Use dueDate if exists, otherwise fallback to date + 30 days
    const dueDate = bill.dueDate ? new Date(bill.dueDate) : new Date(bill.date.getTime() + 30 * 24 * 60 * 60 * 1000);
    const diffTime = now.getTime() - dueDate.getTime();
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) {
      entry.current += balance;
    } else if (diffDays <= 30) {
      entry.days_1_30 += balance;
    } else if (diffDays <= 60) {
      entry.days_31_60 += balance;
    } else if (diffDays <= 90) {
      entry.days_61_90 += balance;
    } else {
      entry.days_90_plus += balance;
    }
  });

  const data = Array.from(vendorMap.values()).filter(e => e.total > 0);
  
  const totals = data.reduce((acc, curr) => {
    acc.total += curr.total;
    acc.current += curr.current;
    acc.days_1_30 += curr.days_1_30;
    acc.days_31_60 += curr.days_31_60;
    acc.days_61_90 += curr.days_61_90;
    acc.days_90_plus += curr.days_90_plus;
    return acc;
  }, { total: 0, current: 0, days_1_30: 0, days_31_60: 0, days_61_90: 0, days_90_plus: 0 });

  return { data, totals };
}
