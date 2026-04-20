import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { CreateInvoiceDialog } from "@/components/invoices/create-invoice-dialog"
import { Plus } from "lucide-react"

import { PageHeader } from "@/components/layout/page-header"

export default async function InvoicesPage() {
  const [invoices, jobOrders] = await Promise.all([
    prisma.invoice.findMany({
      orderBy: { issuedAt: 'desc' },
      include: {
        jobOrder: {
          include: {
            quotation: {
              include: {
                enquiry: {
                  include: { client: { select: { name: true, clientCode: true } } }
                }
              }
            }
          }
        }
      }
    }),
    prisma.jobOrder.findMany({
      include: {
        quotation: {
          include: {
            enquiry: {
              include: { client: { select: { name: true, clientCode: true } } }
            }
          }
        }
      }
    })
  ])

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial & Settlement Ledger"
        title="Billing Control"
        description="Comprehensive revenue tracking and client settlement management."
      >
        <CreateInvoiceDialog jobOrders={jobOrders} customTrigger={
          <div className="rounded-2xl h-14 bg-gradient-to-br from-[#17686F] to-[#07292A] hover:shadow-xl hover:shadow-[#17686F]/20 text-white font-bold uppercase tracking-[0.2em] text-[10px] px-10 flex items-center gap-4 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Invoice
          </div>
        } />
      </PageHeader>

      {/* REGISTRY SECTION */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <DataTable columns={columns} data={invoices} filterColumn="invoiceNumber" searchPlaceholder="Search invoices..." />
      </div>
    </div>
  )
}
