import { prisma } from "@/lib/prisma"
import { History } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import { StockLedgerTable } from "@/components/stock/stock-ledger-table"

export const dynamic = "force-dynamic"

export default async function StockAuditLedgerPage({ 
  searchParams 
}: { 
  searchParams: { q?: string | string[] | undefined } 
}) {
  const query = typeof searchParams.q === 'string' ? searchParams.q : undefined
  
  const movements = await prisma.stockMovement.findMany({
    where: query ? {
      OR: [
        { itemMaster: { itemCode: { contains: query, mode: 'insensitive' } } },
        { itemMaster: { description: { contains: query, mode: 'insensitive' } } },
        { referenceId: { contains: query, mode: 'insensitive' } }
      ]
    } : undefined,
    orderBy: { date: 'desc' },
    include: {
      itemMaster: true,
      batch: true
    }
  })

  return (
    <div className="p-8 space-y-10 pb-24">
      <PageHeader 
        tagline="Inventory Traceability"
        title="Full Audit Ledger"
        description="Comprehensive historical log of all stock movements, adjustments, and receipts."
        icon={History}
      />

      <StockLedgerTable movements={movements} />
    </div>
  )
}
