import { PageHeader } from "@/components/layout/page-header"
import { Settings, PenTool } from "lucide-react"
import { SignaturesManager } from "./signatures-manager"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export default async function SignaturesPage() {
  const users = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' }
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="System Configuration"
        title="Signature Assignment"
        description="Manage official signatures for document signatories."
        icon={PenTool}
      />
      <div className="mt-8">
        <SignaturesManager users={users} />
      </div>
    </div>
  )
}
