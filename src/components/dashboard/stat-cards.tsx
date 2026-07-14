import { prisma } from "@/lib/prisma"
import { StatCardsUI } from "./stat-cards-ui"

export async function StatCards() {
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const tenDaysAgo = new Date()
  tenDaysAgo.setDate(tenDaysAgo.getDate() - 9)
  tenDaysAgo.setHours(0, 0, 0, 0)

  // Fetch data
  const [
    openEnquiries,
    jobOrdersAggr,
    unpaidInvoices,
    revenueAggr,
    activeQuots,
    recentInvoices,
    recentJobs,
    enquiryTrends,
    jobTrends,
    invoiceTrends,
    quotationTrends
  ] = await Promise.all([
    prisma.enquiry.count({ 
      where: { 
        status: { in: ['NEW', 'UNDER_REVIEW'] },
        NOT: { description: "Auto-generated for Direct Quotation" }
      } 
    }),
    prisma.jobOrder.groupBy({ by: ['status'], _count: true, where: { status: { in: ['OPEN', 'IN_PROGRESS', 'QC_REVIEW'] } } }),
    prisma.invoice.count({ where: { status: { in: ['DRAFT', 'SENT'] } } }),
    prisma.invoice.aggregate({
      _sum: { amount: true },
      where: { status: 'PAID', issuedAt: { gte: startOfMonth } }
    }),
    prisma.quotation.count({ where: { status: { in: ['DRAFT', 'SENT'] } } }),
    prisma.invoice.findMany({
      where: { status: 'PAID', issuedAt: { gte: startOfMonth } },
      orderBy: { issuedAt: 'asc' },
      select: { amount: true, issuedAt: true }
    }),
    prisma.jobOrder.findMany({
      take: 3,
      orderBy: { startDate: 'desc' },
      include: {
        client: { select: { name: true, country: true } },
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
    prisma.enquiry.findMany({ 
      where: { 
        createdAt: { gte: tenDaysAgo },
        NOT: { description: "Auto-generated for Direct Quotation" }
      }, 
      select: { createdAt: true } 
    }),
    prisma.jobOrder.findMany({ where: { startDate: { gte: tenDaysAgo } }, select: { startDate: true } }),
    prisma.invoice.findMany({ where: { issuedAt: { gte: tenDaysAgo } }, select: { issuedAt: true } }),
    prisma.quotation.findMany({ where: { createdAt: { gte: tenDaysAgo } }, select: { createdAt: true } })
  ])

  const activeJobs = jobOrdersAggr.reduce((sum, item) => sum + item._count, 0)
  const totalRevenue = revenueAggr._sum.amount || 0
  
  // Build chart data
  const revenueChartData = recentInvoices.map(inv => ({
    name: inv.issuedAt.toLocaleDateString(undefined, { day: '2-digit', month: 'short' }),
    amount: inv.amount
  }))

  // Map recent deals with country flags
  const recentDeals = recentJobs.map(jo => {
    const value = jo.quotation?.quotationItems?.reduce((sum, item) => sum + (item.qty * item.unitPrice), 0) || 0
    return {
      clientName: jo.client?.name || jo.quotation?.enquiry?.client?.name || "Anonymous",
      country: jo.client?.country || jo.quotation?.enquiry?.client?.country || "",
      reference: jo.jobOrderNumber || jo.quotation?.enquiry?.enquiryNumber || "JO-" + jo.id.slice(0, 4),
      value: value
    }
  })

  // Process Real Sparklines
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
    enquiries: processSparkline(enquiryTrends.map(e => e.createdAt), openEnquiries),
    jobs: processSparkline(jobTrends.map(j => j.startDate), activeJobs),
    invoices: processSparkline(invoiceTrends.map(i => i.issuedAt), unpaidInvoices),
    pipeline: processSparkline(quotationTrends.map(q => q.createdAt), activeQuots)
  }

  // Total value for recent deals header
  const recentDealsValue = recentDeals.reduce((sum, d) => sum + d.value, 0)

  const data = {
    openEnquiries,
    activeJobs,
    unpaidInvoices,
    totalRevenue,
    activeQuots,
    recentDealsValue,
    revenueChartData,
    recentDeals,
    sparklineData
  }

  return <StatCardsUI data={data} />
}
