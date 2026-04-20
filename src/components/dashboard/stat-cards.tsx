import { prisma } from "@/lib/prisma"
import { StatCardsUI } from "./stat-cards-ui"

export async function StatCards() {
  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  // Fetch data
  const [
    openEnquiries,
    jobOrdersAggr,
    unpaidInvoices,
    revenueAggr,
    activeQuots,
    recentInvoices,
    recentJobs
  ] = await Promise.all([
    prisma.enquiry.count({ where: { status: { in: ['NEW', 'UNDER_REVIEW'] } } }),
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
        quotation: {
          include: {
            enquiry: { 
              include: { 
                client: {
                  select: {
                    name: true,
                    country: true,
                    clientCode: true
                  }
                } 
              } 
            },
            quotationItems: true
          }
        }
      }
    })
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
      clientName: jo.quotation?.enquiry?.client?.name || "Anonymous",
      country: jo.quotation?.enquiry?.client?.country || "",
      reference: jo.quotation?.enquiry?.enquiryNumber || "JO-" + jo.id.slice(0, 4),
      value: value
    }
  })

  // Dummy sparkline data as requested
  const generateSparkline = (base: number) => {
    return Array.from({ length: 10 }).map(() => ({
      amount: base + Math.floor(Math.random() * 20) - 10
    }))
  }

  const sparklineData = {
    enquiries: generateSparkline(openEnquiries),
    jobs: generateSparkline(activeJobs),
    invoices: generateSparkline(unpaidInvoices),
    pipeline: generateSparkline(activeQuots)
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
