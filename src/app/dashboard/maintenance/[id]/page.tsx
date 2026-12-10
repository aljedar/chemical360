export const dynamic = "force-dynamic"

import { notFound } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { getEquipmentProfile } from "@/app/actions/maintenance"
import { EquipmentProfileClient } from "@/components/maintenance/equipment-profile-client"

export default async function EquipmentProfilePage({
  params,
}: {
  params: { id: string }
}) {
  const [equipment, jobOrders] = await Promise.all([
    getEquipmentProfile(params.id),
    prisma.jobOrder.findMany({
      select: { id: true, jobOrderNumber: true },
      orderBy: { jobOrderNumber: "desc" },
      take: 100,
    }),
  ])

  if (!equipment) {
    notFound()
  }

  return <EquipmentProfileClient equipment={equipment} jobOrders={jobOrders} />
}
