import { prisma } from "@/lib/prisma"
import { DataTable } from "./data-table"
import { columns } from "./columns"
import { NewEnquiryDialog } from "@/components/enquiries/new-enquiry-dialog"
import { Plus } from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"

export default async function EnquiriesPage() {
  const [enquiries, clients] = await Promise.all([
    prisma.enquiry.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        client: {
          select: {
            name: true,
            email: true,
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
      >
        <NewEnquiryDialog clients={clients} customTrigger={
          <div className="rounded-2xl h-14 bg-gradient-to-br from-[#17686F] to-[#07292A] hover:shadow-xl hover:shadow-[#17686F]/20 text-white font-bold uppercase tracking-[0.2em] text-[10px] px-10 flex items-center gap-4 cursor-pointer transition-all active:scale-95 group">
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
