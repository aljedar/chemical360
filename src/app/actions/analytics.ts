"use server"

import { prisma } from "@/lib/prisma"
import { startOfMonth, subMonths, endOfMonth, format } from "date-fns"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

interface MonthlyMetric {
  name: string
  count: number
}

interface RevenueMetric {
  name: string
  revenue: number
}

interface ClientMetric {
  name: string
  amount: number
}

interface AnalyticsData {
  enquiryStats: MonthlyMetric[]
  quoteStats: { name: string; value: number }[]
  revenueStats: RevenueMetric[]
  avgConversionTime: string
  topClients: ClientMetric[]
}

export async function getAnalyticsData(): Promise<AnalyticsData> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const now = new Date()
  const sixMonthsAgo = startOfMonth(subMonths(now, 5))
  const twelveMonthsAgo = startOfMonth(subMonths(now, 11))

  // 1. Enquiries by month (last 6 months)
  const enquiries = await prisma.enquiry.findMany({
    where: { 
      createdAt: { gte: sixMonthsAgo },
      NOT: { description: "Auto-generated for Direct Quotation" }
    },
    select: { createdAt: true }
  })

  const enquiryStats = Array.from({ length: 6 }).map((_, i) => {
    const month = startOfMonth(subMonths(now, 5 - i))
    const count = enquiries.filter((e) => 
      e.createdAt >= month && e.createdAt <= endOfMonth(month)
    ).length
    return { name: format(month, 'MMM'), count }
  })

  // 2. Quotation Statuses
  const quotes = await prisma.quotation.findMany({
    select: { status: true }
  })
  
  const quoteStats = [
    { name: 'Approved', value: quotes.filter((q) => q.status === 'APPROVED').length },
    { name: 'Sent', value: quotes.filter((q) => q.status === 'SENT').length },
    { name: 'Modified', value: quotes.filter((q) => q.status === 'MODIFIED').length },
    { name: 'Rejected', value: quotes.filter((q) => q.status === 'REJECTED').length },
  ].filter(s => s.value > 0)

  // 3. Revenue from PAID invoices (last 12 months)
  const invoices = await prisma.invoice.findMany({
    where: { 
      status: 'PAID',
      issuedAt: { gte: twelveMonthsAgo }
    },
    select: { amount: true, issuedAt: true }
  })

  const revenueStats = Array.from({ length: 12 }).map((_, i) => {
    const month = startOfMonth(subMonths(now, 11 - i))
    const total = invoices.filter((inv) => 
      inv.issuedAt && inv.issuedAt >= month && inv.issuedAt <= endOfMonth(month)
    ).reduce((acc: number, inv) => acc + inv.amount, 0)
    return { name: format(month, 'MMM yy'), revenue: total }
  })

  // 4. KPI: Avg days Enquiry to Job Order
  const jobOrders = await prisma.jobOrder.findMany({
    include: {
      quotation: {
        include: { enquiry: true }
      }
    }
  })

  const conversionDays = jobOrders.map((jo) => {
    const enquiryDate = jo.quotation?.enquiry?.createdAt || jo.startDate || new Date()
    const jobOrderDate = jo.startDate || new Date()
    return (jobOrderDate.getTime() - enquiryDate.getTime()) / (1000 * 60 * 60 * 24)
  })

  const avgConversionTime = conversionDays.length > 0 
    ? (conversionDays.reduce((a: number, b: number) => a + b, 0) / conversionDays.length).toFixed(1)
    : "0"

  // 5. KPI: Top 5 Clients by revenue (AED)
  const clientRevenue = await prisma.invoice.findMany({
    where: { status: 'PAID' },
    include: {
      jobOrder: { include: { quotation: { include: { enquiry: { include: { client: { select: { name: true } } } } } }, client: { select: { name: true } } } },
      quotation: { include: { enquiry: { include: { client: { select: { name: true } } } } } },
      deliveryOrder: { include: { jobOrder: { include: { quotation: { include: { enquiry: { include: { client: { select: { name: true } } } } } }, client: { select: { name: true } } } } } }
    }
  })

  const clientMap: Record<string, number> = {}
  clientRevenue.forEach((inv) => {
    const clientName = 
      inv.jobOrder?.client?.name ||
      inv.jobOrder?.quotation?.enquiry?.client?.name ||
      inv.quotation?.enquiry?.client?.name ||
      inv.deliveryOrder?.jobOrder?.client?.name ||
      inv.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.name ||
      "Unknown client"
    clientMap[clientName] = (clientMap[clientName] || 0) + inv.amount
  })

  const topClients = Object.entries(clientMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, amount]) => ({ name, amount }))

  return {
    enquiryStats,
    quoteStats,
    revenueStats,
    avgConversionTime,
    topClients
  }
}

export async function getVATSummary(startDate: Date, endDate: Date) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const invoices = await prisma.invoice.findMany({
    where: {
      issuedAt: {
        gte: startDate,
        lte: endDate
      }
    },
    select: { vatAmount: true, amount: true }
  })

  const totalVAT = invoices.reduce((acc: number, inv) => acc + inv.vatAmount, 0)
  const totalSales = invoices.reduce((acc: number, inv) => acc + inv.amount, 0)

  return {
    totalVAT,
    totalSales,
    invoiceCount: invoices.length
  }
}
