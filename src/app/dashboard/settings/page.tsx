import { prisma } from "@/lib/prisma"
import { SettingsContent } from "./settings-content"

export default async function SettingsPage() {
  const users = await prisma.user.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, role: true, image: true }
  })

  return <SettingsContent users={users} />
}
