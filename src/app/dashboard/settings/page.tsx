import { prisma } from "@/lib/prisma"
import { SettingsContent } from "./settings-content"

export default async function SettingsPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, image: true }
  })

  const settingsRaw = await prisma.systemSettings.findMany()
  const settings = settingsRaw.reduce((acc, curr) => {
    acc[curr.key] = curr.value
    return acc
  }, {} as Record<string, string>)

  return <SettingsContent users={users} initialSettings={settings} initialTab={searchParams.tab as string | undefined} />
}
