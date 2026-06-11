import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"
import { columns } from "./columns"
import { doColumns } from "./do-columns"
import { CreateInvoiceDialog } from "@/components/invoices/create-invoice-dialog"
import { CreateDeliveryOrderBillingDialog } from "@/components/invoices/create-delivery-order-billing-dialog"
import { Plus, Receipt } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { PageHeader } from "@/components/layout/page-header"

export default async function InvoicesPage() {
  const [invoices, jobOrders, deliveryOrders] = await Promise.all([
    prisma.invoice.findMany({
      take: 50,
      orderBy: { issuedAt: 'desc' },
      select: {
        id: true,
        invoiceNumber: true,
        amount: true,
        status: true,
        issuedAt: true,
        dueDate: true,
        jobOrder: {
          select: {
            id: true,
            quotation: {
              select: {
                enquiry: {
                  select: { client: { select: { name: true } } }
                }
              }
            }
          }
        },
        quotation: {
          select: {
            id: true,
            enquiry: {
              select: { client: { select: { name: true } } }
            }
          }
        }
      }
    }),
    prisma.jobOrder.findMany({
      take: 50,
      orderBy: { id: 'desc' },
      select: {
        id: true,
        clientPurchaseOrder: true,
        quotation: {
          select: {
            enquiry: {
              select: {
                enquiryNumber: true,
                client: {
                  select: {
                    name: true,
                    trn: true,
                    address: true,
                    email: true,
                    phone: true,
                    clientCode: true
                  }
                }
              }
            }
          }
        },
        items: {
          select: {
            id: true,
            quantity: true,
            unitPrice: true,
            itemMaster: {
              select: { description: true, unit: true }
            },
            deliveryItems: {
              select: { qtyDelivered: true }
            }
          }
        }
      }
    }),
    prisma.deliveryOrder.findMany({
      take: 50,
      orderBy: { date: 'desc' },
      select: {
        id: true,
        doNumber: true,
        date: true,
        jobOrder: {
          select: {
            id: true,
            jobOrderNumber: true,
            client: { select: { name: true, clientCode: true } },
            quotation: {
              select: {
                enquiry: {
                  select: { client: { select: { name: true, clientCode: true } } }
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
        <div className="flex items-center gap-3">
          <CreateInvoiceDialog jobOrders={jobOrders} customTrigger={
            <button className="h-12 w-12 flex items-center justify-center bg-white border border-slate-200 text-slate-500 rounded-2xl hover:bg-slate-50 hover:text-[#17686F] hover:border-[#17686F]/30 transition-all shadow-sm" title="Add Manual Invoice">
              <Receipt className="h-5 w-5" />
            </button>
          } />
          
          <CreateDeliveryOrderBillingDialog jobOrders={jobOrders} customTrigger={
            <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
              <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Create Delivery Order
            </div>
          } />
        </div>
      </PageHeader>

      {/* REGISTRY SECTION */}
      <Tabs defaultValue="delivery-orders" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2 mb-8 bg-slate-100 rounded-2xl p-1 h-14">
          <TabsTrigger value="delivery-orders" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-[#17686F] data-[state=active]:shadow-sm transition-all h-full">Delivery Orders</TabsTrigger>
          <TabsTrigger value="invoices" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-amber-600 data-[state=active]:shadow-sm transition-all h-full">Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="delivery-orders">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={doColumns} data={deliveryOrders} filterColumn="doNumber" searchPlaceholder="Search delivery orders..." />
          </div>
        </TabsContent>

        <TabsContent value="invoices">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={columns} data={invoices} filterColumn="invoiceNumber" searchPlaceholder="Search invoices..." />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
