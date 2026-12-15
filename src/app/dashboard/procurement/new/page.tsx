/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { PurchaseOrderForm } from "@/components/procurement/purchase-order-form"
import { ShieldCheck, Info } from "lucide-react"

export default async function NewPurchaseOrderPage({
  searchParams,
}: {
  searchParams: { material?: string, qty?: string }
}) {
  const [suppliers, jobOrders, itemMasters, users] = await Promise.all([
    prisma.supplier.findMany({ 
      orderBy: { name: 'asc' } 
    }),
    prisma.jobOrder.findMany({
      where: { status: { in: ['OPEN', 'IN_PROGRESS'] } },
      include: {
        quotation: {
          include: {
            enquiry: {
              include: { client: true }
            }
          }
        }
      },
      orderBy: { startDate: 'desc' }
    }),
    prisma.itemMaster.findMany({
      orderBy: { itemCode: 'asc' }
    }),
    prisma.user.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' }
    })
  ])

  // If no suppliers exist, we should seed or create one first
  if (suppliers.length === 0) {
    await prisma.supplier.create({
      data: { 
        name: "JAF ARC Default Supplier", 
        email: "procurement@jafarc.com",
        phone: "+97140000000",
        supplierCode: "JAFD",
        status: "ACTIVE",
        country: "United Arab Emirates",
        category: "General / Indirect",
        class: "C"
      }
    })
    return NewPurchaseOrderPage({ searchParams }) // Recursive call once supplier is created
  }

  return (
    <div className="space-y-10 py-6 px-12 max-w-[1600px] mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-4xl font-black tracking-tight text-[#1D3534]">
            Initiate <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">Acquisition</span>
          </h2>
          <div className="flex items-center gap-3">
             <div className="h-px w-8 bg-[#17686F]/30" />
             <p className="text-muted-foreground uppercase text-[10px] tracking-[0.3em] font-black opacity-60">Authorize Procurement Session // Inventory Inbound Protocol</p>
          </div>
        </div>
        <div className="flex items-center gap-3 bg-black text-white px-4 py-2 border-2 border-black font-black uppercase text-[9px] tracking-widest shadow-[4px_4px_0px_0px_rgba(0,0,0,0.1)]">
           <ShieldCheck className="h-4 w-4" /> Secure Registry Session
        </div>
      </div>

      <div className="max-w-6xl mx-auto">
        <PurchaseOrderForm 
          suppliers={suppliers} 
          jobOrders={jobOrders} 
          itemMasters={itemMasters}
          users={users}
          defaultMaterial={searchParams.material || ""}
          defaultQty={searchParams.qty ? parseFloat(searchParams.qty) : 1}
        />
        
        <div className="mt-10 flex items-center justify-center gap-6 opacity-20 hover:opacity-100 transition-opacity">
           <div className="h-px w-20 bg-foreground/20" />
           <div className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.5em] text-foreground">
              <Info className="h-3 w-3" /> System Audit Trace: Enabled
           </div>
           <div className="h-px w-20 bg-foreground/20" />
        </div>
      </div>
    </div>
  )
}
