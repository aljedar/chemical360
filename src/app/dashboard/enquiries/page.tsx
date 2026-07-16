import { prisma } from "@/lib/prisma"
import { DataTable } from "./data-table"
import { columns } from "./columns"
import { NewEnquiryDialog } from "@/components/enquiries/new-enquiry-dialog"
import { Plus } from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"

export default async function EnquiriesPage() {
  const [enquiries, clients] = await Promise.all([
    prisma.enquiry.findMany({
      where: {
        NOT: {
          description: "Auto-generated for Direct Quotation"
        }
      },
      take: 50,
      orderBy: { createdAt: 'desc' },
      include: {
        client: {
          select: {
            name: true,
            email: true,
            phone: true,
            clientCode: true
          }
        },
        quotations: {
          select: {
            id: true,
            status: true
          }
        }
      }
    }),
    prisma.client.findMany({
      select: {
        id: true,
        name: true
      }
    })
  ])

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Lead & Opportunity Management"
        title="Enquiry Registry"
        description="Centralized tracking for all strategic prospects and client inquiries."
        icon={Plus}
      >
        <NewEnquiryDialog clients={clients} customTrigger={
          <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Enquiry
          </div>
        } />
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable columns={columns} data={enquiries} searchPlaceholder="Search enquiries..." />
      </div>
    </div>
  )
}
