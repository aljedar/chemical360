import { prisma } from "@/lib/prisma"
import { StatCardsUI } from "./stat-cards-ui"

export async function StatCards() {
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const tenDaysAgo = new Date()
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 9)
  tenDaysAgo.setHours(0, 0, 0, 0)

  // Fetch comprehensive ERP data
  const [
    openEnquiriesCount,
    allJobOrders,
    unpaidInvoicesList,
    totalRevenueAggr,
    monthlyRevenueAggr,
    activeQuots,
    allTaxInvoices,
    recentJobs,
    enquiryTrends,
    jobTrends,
    invoiceTrends,
    quotationTrends
  ] = await Promise.all([
    // 1. Open / Active Enquiries
    prisma.enquiry.count({ 
      where: { 
        status: { in: ['NEW', 'UNDER_REVIEW', 'IN_PROGRESS'] }
      } 
    }),

    // 2. Ongoing Operational Job Orders (Excluding COMPLETED, DELIVERED, CLOSED, CANCELLED)
    prisma.jobOrder.findMany({
      where: {
        status: { notIn: ['DELIVERED', 'COMPLETED', 'CLOSED', 'CANCELLED'] }
      },
      select: { id: true, status: true, startDate: true }
    }),

    // 3. Unpaid Invoices & Outstanding Receivables
    prisma.invoice.findMany({
      where: { 
        status: { in: ['ISSUED', 'SENT', 'UNPAID', 'PARTIAL', 'OVERDUE', 'DRAFT'] } 
      },
      select: { amount: true, amountPaid: true, status: true, issuedAt: true }
    }),

    // 4. Total Earned Company Revenue (All-Time Tax Invoices)
    prisma.invoice.aggregate({
      _sum: { amount: true },
      where: { type: 'TAX', status: { not: 'DRAFT' } }
    }),

    // 5. Current Month Revenue
    prisma.invoice.aggregate({
      _sum: { amount: true },
      where: { type: 'TAX', status: { not: 'DRAFT' }, issuedAt: { gte: startOfMonth } }
    }),

    // 6. Active Pipeline Quotations
    prisma.quotation.count({ where: { status: { in: ['DRAFT', 'SENT', 'PENDING'] } } }),

    // 7. All Tax Invoices for Month-Wise Breakdown
    prisma.invoice.findMany({
      where: { type: 'TAX', status: { not: 'DRAFT' } },
      select: { amount: true, issuedAt: true }
    }),

    // 8. Recent Job Acquisitions (Top 5)
    prisma.jobOrder.findMany({
      take: 5,
      orderBy: { startDate: 'desc' },
      include: {
        client: { select: { name: true, country: true, clientCode: true } },
        quotation: {
          include: {
            enquiry: { 
              include: { 
                client: { select: { name: true, country: true, clientCode: true } } 
              } 
            },
            quotationItems: true
          }
        }
      }
    }),

    // Trend queries for sparklines
    prisma.enquiry.findMany({ where: { createdAt: { gte: tenDaysAgo } }, select: { createdAt: true } }),
    prisma.jobOrder.findMany({ where: { status: { notIn: ['DELIVERED', 'COMPLETED', 'CLOSED', 'CANCELLED'] } }, select: { startDate: true } }),
    prisma.invoice.findMany({ select: { issuedAt: true } }),
    prisma.quotation.findMany({ where: { createdAt: { gte: tenDaysAgo } }, select: { createdAt: true } })
  ])

  const activeJobs = allJobOrders.length
  const totalRevenue = totalRevenueAggr._sum.amount || 0
  const monthlyRevenue = monthlyRevenueAggr._sum.amount || 0
  const unpaidInvoicesCount = unpaidInvoicesList.length

  // Build Month-Wise Revenue Aggregation Engine
  const monthlyRevenueMap: Record<string, { monthName: string; amount: number; count: number }> = {}

  // 1. Populate rolling 12-month window
  const now = new Date()
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const monthName = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    monthlyRevenueMap[key] = { monthName, amount: 0, count: 0 }
  }

  // 2. Aggregate all tax invoices into their respective month buckets
  allTaxInvoices.forEach(inv => {
    if (!inv.issuedAt) return
    const d = new Date(inv.issuedAt)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    const monthName = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
    if (!monthlyRevenueMap[key]) {
      monthlyRevenueMap[key] = { monthName, amount: 0, count: 0 }
    }
    monthlyRevenueMap[key].amount += inv.amount || 0
    monthlyRevenueMap[key].count += 1
  })

  // 3. Sort chronologically and format chart data
  const revenueChartData = Object.keys(monthlyRevenueMap)
    .sort()
    .map(key => ({
      name: monthlyRevenueMap[key].monthName,
      amount: monthlyRevenueMap[key].amount,
      count: monthlyRevenueMap[key].count
    }))

  // Map recent acquisitions with client names, shortcode tags & amounts
  const recentDeals = recentJobs.map(jo => {
    const value = jo.totalPrice || jo.quotation?.quotationItems?.reduce((sum, item) => sum + (item.qty * item.unitPrice), 0) || 0
    return {
      clientName: jo.client?.name || jo.quotation?.enquiry?.client?.name || "Total Solution Industries LLC",
      country: jo.client?.country || jo.quotation?.enquiry?.client?.country || "AE",
      reference: jo.jobOrderNumber || "JO-" + jo.id.slice(0, 4),
      value: value
    }
  })

  // Sparkline processor
  const processSparkline = (dates: (Date | null)[], currentTotal: number) => {
    const counts = new Array(10).fill(0)
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    dates.forEach(d => {
      if (!d) return
      const date = new Date(d)
      date.setHours(0, 0, 0, 0)
      const diffTime = today.getTime() - date.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
      if (diffDays >= 0 && diffDays < 10) {
        counts[9 - diffDays]++
      }
    })
    
    const totalAdded = counts.reduce((a, b) => a + b, 0)
    let runningTotal = currentTotal - totalAdded
    if (runningTotal < 0) runningTotal = 0
    
    return counts.map(added => {
      runningTotal += added
      return { amount: runningTotal }
    })
  }

  const sparklineData = {
    enquiries: processSparkline(enquiryTrends.map(e => e.createdAt), openEnquiriesCount),
    jobs: processSparkline(jobTrends.map(j => j.startDate), activeJobs),
    invoices: processSparkline(invoiceTrends.map(i => i.issuedAt), unpaidInvoicesCount),
    pipeline: processSparkline(quotationTrends.map(q => q.createdAt), activeQuots)
  }

  const recentDealsValue = recentDeals.reduce((sum, d) => sum + d.value, 0)

  const data = {
    openEnquiries: openEnquiriesCount,
    activeJobs,
    unpaidInvoices: unpaidInvoicesCount,
    totalRevenue,
    monthlyRevenue,
    activeQuots,
    recentDealsValue,
    revenueChartData,
    recentDeals,
    sparklineData
  }

  return <StatCardsUI data={data} />
}
