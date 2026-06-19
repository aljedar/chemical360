import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { ClientDashboardLayout } from "@/components/layout/client-dashboard-layout"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session: any = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  const role = session.user?.role || "ADMIN"

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U"
    const parts = name.split(" ")
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.substring(0, 2).toUpperCase()
  }

  const initials = getInitials(session.user?.name || session.user?.email)

  return (
    <ClientDashboardLayout session={session} role={role} initials={initials}>
      {children}
    </ClientDashboardLayout>
  )
}
