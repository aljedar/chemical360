export const dynamic = "force-dynamic"

import { getMaintenanceDashboardData } from "@/app/actions/maintenance"
import { MaintenanceDashboardClient } from "@/components/maintenance/maintenance-dashboard-client"

export default async function MaintenancePage() {
  const data = await getMaintenanceDashboardData()
  return <MaintenanceDashboardClient initialData={data} />
}
