/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { PurchaseOrderView } from "@/components/documents/purchase-order-view"

export const dynamic = "force-dynamic"

export default async function PurchaseOrderPrintPage({ params }: { params: { id: string } }) {
  // queryRaw payload equivalent for procurement page
  const pos = await prisma.$queryRaw`
    SELECT 
      po.*,
      s.name as "supplierName",
      s.country as "supplierCountry",
      s.email as "supplierEmail",
      s.phone as "supplierPhone",
      s.trn as "supplierTrn",
      s.address as "supplierAddress",
      c.name as "clientName"
    FROM "PurchaseOrder" po
    LEFT JOIN "Supplier" s ON po."supplierId" = s.id
    LEFT JOIN "JobOrder" jo ON po."jobOrderId" = jo.id
    LEFT JOIN "Quotation" q ON jo."quotationId" = q.id
    LEFT JOIN "Enquiry" e ON q."enquiryId" = e.id
    LEFT JOIN "Client" c ON e."clientId" = c.id
    WHERE po.id = ${params.id}
    LIMIT 1
  ` as any[]

  const poRaw = pos[0]

  if (!poRaw) {
    notFound()
  }

  const items = await prisma.$queryRaw`
    SELECT poi.*, im.description as "itemDescription", im.unit as "itemUnit"
    FROM "PurchaseOrderItem" poi
    LEFT JOIN "ItemMaster" im ON poi."itemMasterId" = im.id
    WHERE poi."poId" = ${poRaw.id}
  ` as any[]

  // Combine into structured format that matched component expectations
  const po = {
    ...poRaw,
    supplier: {
      name: poRaw.supplierName,
      trn: poRaw.supplierTrn,
      address: poRaw.supplierAddress,
      email: poRaw.supplierEmail,
      phone: poRaw.supplierPhone,
    },
    items: items.map(item => ({
      ...item,
      unitPrice: Number(item.unitCost) || 0,
      quantity: Number(item.qty) || 0,
      itemMaster: {
        description: item.itemDescription,
        unit: item.itemUnit
      }
    }))
  }

  return (
    <div className="w-full min-h-screen bg-white">
      <PurchaseOrderView po={po} />
    </div>
  )
}
