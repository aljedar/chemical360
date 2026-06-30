import { prisma } from "@/lib/prisma"
import { SettingsContent } from "./settings-content"

export default async function SettingsPage({ searchParams }: { searchParams: { [key: string]: string | string[] | undefined } }) {
  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, image: true }
  })

  return <SettingsContent users={users} initialTab={searchParams.tab as string | undefined} />
}
