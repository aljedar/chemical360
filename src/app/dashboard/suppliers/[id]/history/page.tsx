import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { History, Building2, ShoppingCart, ArrowLeft } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SupplierHistoryPipeline } from "./supplier-history-pipeline"

export default async function SupplierHistoryPage({ params }: { params: { id: string } }) {
  const supplier = await prisma.supplier.findUnique({
    where: { id: params.id },
    include: {
      purchaseOrders: {
        include: {
          items: {
            include: { itemMaster: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      },
      auditLogs: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!supplier) notFound()

  // Calculate totals
  const totalPOs = supplier.purchaseOrders.length
  const totalSpend = supplier.purchaseOrders.reduce((sum, po) => {
    return sum + po.items.reduce((itemSum, item) => itemSum + (item.qty * item.unitCost), 0)
  }, 0)

  const manualJournalLines = await prisma.journalLine.findMany({
    where: {
      contactId: params.id,
      account: {
        accountNumber: { startsWith: "2205" }
      },
      journalEntry: {
        sourceType: "MANUAL",
        status: "POSTED"
      }
    },
    include: {
      journalEntry: true
    }
  })

  // Map to pipeline format
  const poItems = supplier.purchaseOrders.map(po => ({
    id: po.id,
    date: po.createdAt,
    poNumber: po.poNumber,
    status: po.controlStatus,
    items: po.items.map(item => ({
      qty: item.qty,
      description: item.itemMaster?.itemCode || "Unknown",
      unitCost: item.unitCost
    })),
    totalAmount: po.items.reduce((sum, item) => sum + (item.qty * item.unitCost), 0),
    isManualJournal: false
  }))

  const mjItems = manualJournalLines.map(line => {
    const reference = line.journalEntry.reference || `JE-${String(line.journalEntry.journalNumber).padStart(4, '0')}`;
    const amount = line.debit !== 0 ? line.debit : line.credit;
    return {
      id: `mj-${line.id}`,
      date: line.journalEntry.date,
      poNumber: reference,
      status: "POSTED",
      isManualJournal: true,
      items: [{
        qty: 1,
        description: line.description 
          ? `${line.description} (Manual Journal Entry)` 
          : (line.journalEntry.description 
            ? `${line.journalEntry.description} (Manual Journal Entry)` 
            : "Manual Journal Entry"),
        unitCost: amount
      }],
      totalAmount: amount
    }
  })

  const pipelineData = [...poItems, ...mjItems].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  )

  return (
    <div className="p-8 space-y-12 pb-24 max-w-7xl mx-auto">
      <div className="flex items-center gap-6">
        <Link href={`/dashboard/suppliers/${supplier.id}`}>
          <Button variant="ghost" className="h-12 w-12 rounded-2xl bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all p-0">
             <ArrowLeft className="h-5 w-5 text-slate-400" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Supplier Traceability"
          title={`History: ${supplier.name}`}
          description={`Purchase orders and interaction history`}
          icon={Building2}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total POs</p>
            <h3 className="text-3xl font-black text-[#1D3534]">{totalPOs}</h3>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
            <ShoppingCart className="h-8 w-8" />
          </div>
        </div>
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Spend</p>
            <h3 className="text-3xl font-black text-[#1D3534]">{totalSpend.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-lg text-slate-400">AED</span></h3>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-500">
            <History className="h-8 w-8" />
          </div>
        </div>
      </div>

      <div className="space-y-8">
        <SupplierHistoryPipeline data={pipelineData} />
      </div>
    </div>
  )
}
