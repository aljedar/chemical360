import { prisma } from "@/lib/prisma"
import { SettingsContent } from "./settings-content"
import { requireAdmin } from "@/lib/auth"

export default async function SettingsPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  await requireAdmin();

  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, image: true }
  })

  const settingsRaw = await prisma.systemSettings.findMany()
  const settings = settingsRaw.reduce((acc, curr) => {
    acc[curr.key] = curr.value
    return acc
  }, {} as Record<string, string>)

  const sequences = await prisma.sequenceConfig.findMany({ orderBy: { key: "asc" } })
  const approvals = await prisma.approvalRule.findMany({ orderBy: { entityType: "asc" } })
  const auditLogs = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 })

  return <SettingsContent 
    users={users} 
    initialSettings={settings} 
    sequences={sequences}
    approvals={approvals}
    auditLogs={auditLogs}
    initialTab={searchParams.tab as string | undefined} 
  />
}
