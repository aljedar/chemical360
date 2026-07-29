/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { NewQuotationDialog } from "@/components/quotations/new-quotation-dialog"
import { Plus } from "lucide-react"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

import { PageHeader } from "@/components/layout/page-header"

export default async function QuotationsPage() {
  const session = await getServerSession(authOptions)
  const loggedInUserName = session?.user?.name || ""

  const [quotations, approvedEnquiries, itemMasters, employees, clients] = await Promise.all([
    prisma.quotation.findMany({
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        enquiry: {
          include: { client: { select: { id: true, name: true, clientCode: true, country: true, website: true } } }
        },
        quotationItems: true,
        jobOrders: { select: { id: true, jobOrderNumber: true } }
      }
    }),
    prisma.enquiry.findMany({
      where: { 
        status: { in: ["NEW", "APPROVED"] },
        NOT: {
          description: "Auto-generated for Direct Quotation"
        }
      },
      include: { client: { select: { id: true, name: true, clientCode: true, country: true, website: true } } },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.itemMaster.findMany({
      where: { isNonSellable: false },
      orderBy: { itemCode: 'asc' },
      select: { itemCode: true, description: true, drawingNo: true, revision: true, unit: true, sellingPrice: true, pdfUrl: true }
    }),
    prisma.employee.findMany({
      select: { id: true, name: true, lastName: true },
      orderBy: { name: 'asc' }
    }),
    prisma.client.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true, clientCode: true, country: true }
    })
  ])

  // Only keep the latest revision per enquiry
  const latestQuotationsMap = new Map<string, typeof quotations[0]>()
  quotations.forEach(q => {
    const existing = latestQuotationsMap.get(q.enquiryId)
    if (!existing || q.version > existing.version) {
      latestQuotationsMap.set(q.enquiryId, q)
    }
  })
  const latestQuotations = Array.from(latestQuotationsMap.values())
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

  // Enrich quotations with drawing info from item masters
  const enrichedQuotations = latestQuotations.map(q => {
    const drawings = q.quotationItems
      .map(qi => itemMasters.find(im => im.itemCode === qi.itemCode))
      .filter(im => im && im.pdfUrl)
      .map(im => ({ itemCode: im!.itemCode, pdfUrl: im!.pdfUrl }))

    return {
      ...q,
      drawings
    }
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Proposal & Costing Center"
        title="Quotation Master"
        description="Detailed financial modeling and official proposal generation matrix."
        icon={Plus}
      >
        <NewQuotationDialog quotations={latestQuotations} enquiries={approvedEnquiries} itemMasters={itemMasters as any} users={employees} loggedInUser={loggedInUserName} clients={clients} customTrigger={
          <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Quotation
          </div>
        } />
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable columns={columns as any} data={enrichedQuotations} filterColumn="enquiry_enquiryNumber" searchPlaceholder="Search quotations..." />
      </div>
    </div>
  )
}
