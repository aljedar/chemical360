import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { doColumns } from "./do-columns"
import { CreateInvoiceDialog } from "@/components/invoices/create-invoice-dialog"
import { Plus } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { PageHeader } from "@/components/layout/page-header"

export default async function InvoicesPage() {
  const [invoices, jobOrders, deliveryOrders] = await Promise.all([
    prisma.invoice.findMany({
      orderBy: { issuedAt: 'desc' },
      include: {
        jobOrder: {
          include: {
            quotation: {
              include: {
                enquiry: {
                  include: { client: { select: { name: true } } }
                }
              }
            }
          }
        },
        quotation: {
          include: {
            enquiry: {
              include: { client: { select: { name: true } } }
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
              select: {
                enquiryNumber: true,
                client: true
              }
            }
          }
        },
        items: {
          include: { itemMaster: true }
        }
      }
    }),
    prisma.deliveryOrder.findMany({
      orderBy: { date: 'desc' },
      include: {
        jobOrder: {
          include: {
            client: { select: { name: true, clientCode: true } },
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
    })
  ])

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial & Settlement Ledger"
        title="Billing Control"
        description="Comprehensive revenue tracking and client settlement management."
        icon={Plus}
      >
        <CreateInvoiceDialog jobOrders={jobOrders} customTrigger={
          <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Invoice
          </div>
        } />
      </PageHeader>

      {/* REGISTRY SECTION */}
      <Tabs defaultValue="invoices" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2 mb-8 bg-slate-100 rounded-2xl p-1 h-14">
          <TabsTrigger value="invoices" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-[#17686F] data-[state=active]:shadow-sm transition-all h-full">Invoices</TabsTrigger>
          <TabsTrigger value="delivery-orders" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-amber-600 data-[state=active]:shadow-sm transition-all h-full">Delivery Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="invoices">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={columns} data={invoices} filterColumn="invoiceNumber" searchPlaceholder="Search invoices..." />
          </div>
        </TabsContent>

        <TabsContent value="delivery-orders">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={doColumns} data={deliveryOrders} filterColumn="doNumber" searchPlaceholder="Search delivery orders..." />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
