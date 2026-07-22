import { prisma } from "@/lib/prisma"
import { DataTable } from "../enquiries/data-table"

export const dynamic = 'force-dynamic'
import { columns } from "./columns"
import { doColumns } from "./do-columns"
import { CreateInvoiceDialog } from "@/components/invoices/create-invoice-dialog"
import { CreateDeliveryOrderBillingDialog } from "@/components/invoices/create-delivery-order-billing-dialog"
import { Plus, Receipt } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

import { PageHeader } from "@/components/layout/page-header"

export default async function InvoicesPage({
  searchParams
}: {
  searchParams?: { tab?: string }
}) {
  const activeTab = searchParams?.tab || "tax-invoices"

  const [invoices, jobOrders, deliveryOrders, employees] = await Promise.all([
    prisma.invoice.findMany({
      take: 50,
      orderBy: { issuedAt: 'desc' },
      select: {
        id: true,
        invoiceNumber: true,
        type: true,
        revision: true,
        authorizedBySignature: true,
        amount: true,
        vatAmount: true,
        amountPaid: true,
        status: true,
        issuedAt: true,
        dueDate: true,
        remarks: true,
        authorizedByName: true,
        items: true,
        jobOrder: {
          select: {
            id: true,
            jobOrderNumber: true,
            items: {
              include: { itemMaster: true }
            },
            quotation: {
              select: {
                enquiry: {
                  select: { client: { select: { name: true, clientCode: true } } }
                }
              }
            }
          }
        },
        deliveryOrder: {
          select: {
            doNumber: true,
            id: true,
            items: {
              include: {
                jobOrderItem: {
                  include: { itemMaster: true }
                }
              }
            }
          }
        },
        quotation: {
          select: {
            id: true,
            quotationNumber: true,
            quotationItems: true,
            enquiry: {
              select: {
                enquiryNumber: true,
                client: { select: { name: true, clientCode: true } }
              }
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
        jobOrderNumber: true,
        clientPurchaseOrder: true,
        client: {
          select: { name: true }
        },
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
      orderBy: [
        { date: 'desc' },
        { doNumber: 'desc' }
      ],
      select: {
        id: true,
        doNumber: true,
        status: true,
        date: true,
        revision: true,
        authorizedBySignature: true,
        invoices: { select: { id: true } },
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
            },
            items: {
              select: {
                id: true,
                quantity: true,
                unitPrice: true,
                itemMaster: { select: { description: true } },
                deliveryItems: {
                  select: { deliveryOrderId: true, qtyDelivered: true }
                }
              }
            }
          }
        },
        items: {
          select: {
            qtyDelivered: true,
            jobOrderItem: {
              select: { unitPrice: true }
            }
          }
        }
      }
    }),
    prisma.employee.findMany({
      select: { id: true, name: true, lastName: true },
      orderBy: { name: 'asc' }
    })
  ])

  const taxInvoices = invoices.filter(i => i.type === "TAX")
  const proformaInvoices = invoices.filter(i => i.type === "PROFORMA")

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Financial & Settlement Ledger"
        title="Billing Control"
        description="Comprehensive revenue tracking and client settlement management."
        icon={Plus}
      >
        <div className="flex items-center gap-3">
          <CreateInvoiceDialog jobOrders={jobOrders} employees={employees} customTrigger={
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
      <Tabs defaultValue={activeTab} className="w-full">
        <TabsList className="grid w-full max-w-2xl grid-cols-3 mb-8 bg-slate-100 rounded-2xl p-1 h-14">
          <TabsTrigger value="delivery-orders" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-[#17686F] data-[state=active]:shadow-sm transition-all h-full">Delivery Orders</TabsTrigger>
          <TabsTrigger value="tax-invoices" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-amber-600 data-[state=active]:shadow-sm transition-all h-full">Tax Invoices</TabsTrigger>
          <TabsTrigger value="proforma-invoices" className="rounded-xl text-[11px] font-bold tracking-widest uppercase data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm transition-all h-full">Proforma Invoices</TabsTrigger>
        </TabsList>

        <TabsContent value="delivery-orders">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={doColumns} data={deliveryOrders} filterColumn="doNumber" searchPlaceholder="Search delivery orders..." meta={{ admins: employees }} />
          </div>
        </TabsContent>

        <TabsContent value="tax-invoices">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={columns} data={taxInvoices} filterColumn="invoiceNumber" searchPlaceholder="Search tax invoices..." meta={{ admins: employees }} />
          </div>
        </TabsContent>

        <TabsContent value="proforma-invoices">
          <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
            <DataTable columns={columns} data={proformaInvoices} filterColumn="invoiceNumber" searchPlaceholder="Search proforma invoices..." meta={{ admins: employees }} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
