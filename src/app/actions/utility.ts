import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

interface SearchResult {
  id: string
  type: string
  title: string
  subtitle?: string
  href: string
}

export async function globalSearch(query: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  if (!query || query.length < 2) return []

  const [clients, enquiries, jobOrders, invoices] = await Promise.all([
    prisma.client.findMany({
      where: { name: { contains: query }, isDeleted: false },
      take: 5
    }),
    prisma.enquiry.findMany({
      where: { 
        enquiryNumber: { contains: query },
        NOT: { description: "Auto-generated for Direct Quotation" }
      },
      take: 5,
      include: { client: { select: { id: true, name: true, clientCode: true, country: true } } }
    }),
    prisma.jobOrder.findMany({
      where: { id: { contains: query } }, // Simplification for demo
      take: 5,
      include: { quotation: { include: { enquiry: { include: { client: { select: { id: true, name: true, clientCode: true, country: true } } } } } } }
    }),
    prisma.invoice.findMany({
      where: { invoiceNumber: { contains: query } },
      take: 5,
      include: { jobOrder: { include: { quotation: { include: { enquiry: { include: { client: { select: { id: true, name: true, clientCode: true, country: true } } } } } } } } }
    })
  ])

  const results: SearchResult[] = []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clients.forEach((c: any) => results.push({ id: c.id, type: 'Client', title: c.name, href: `/dashboard/clients` }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  enquiries.forEach((e: any) => results.push({ id: e.id, type: 'Enquiry', title: e.enquiryNumber, subtitle: e.client.name, href: `/dashboard/enquiries/${e.id}` }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  jobOrders.forEach((j: any) => results.push({ id: j.id, type: 'Job Order', title: `JO-${j.id.slice(0, 8).toUpperCase()}`, subtitle: j.quotation.enquiry.client.name, href: `/dashboard/job-orders/${j.id}` }))
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoices.forEach((i: any) => results.push({ id: i.id, type: 'Invoice', title: i.invoiceNumber, subtitle: i.jobOrder.quotation.enquiry.client.name, href: `/dashboard/invoices/${i.id}` }))

  return results
}

export async function getExportData(module: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let data: any[] = []
  
  switch (module) {
    case 'clients':
      data = await prisma.client.findMany({ where: { isDeleted: false } })
      break
    case 'enquiries':
      data = await prisma.enquiry.findMany({ 
        where: {
          NOT: { description: "Auto-generated for Direct Quotation" }
        },
        include: { client: { select: { id: true, name: true, clientCode: true, country: true } } } 
      })
      break
    case 'job-orders':
      data = await prisma.jobOrder.findMany({ include: { quotation: { include: { enquiry: { include: { client: { select: { id: true, name: true, clientCode: true, country: true } } } } } } } })
      break
    case 'invoices':
      data = await prisma.invoice.findMany({ include: { jobOrder: { include: { quotation: { include: { enquiry: { include: { client: { select: { id: true, name: true, clientCode: true, country: true } } } } } } } } } })
      break
    case 'stock':
      data = await prisma.stockMovement.findMany()
      break
  }

  return data
}
