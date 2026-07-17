import { PageHeader } from "@/components/layout/page-header"
import { Settings, PenTool } from "lucide-react"
import { SignaturesManager } from "./signatures-manager"
import { OFFICIAL_SIGNATORIES } from "@/components/signatures/signature-selector"
import { prisma } from "@/lib/prisma"

export const dynamic = 'force-dynamic'

export default async function SignaturesPage() {
  const dbUsers = await prisma.user.findMany({
    where: { name: { in: OFFICIAL_SIGNATORIES } },
    select: { id: true, name: true, email: true, signatureUrl: true }
  })

  const users = OFFICIAL_SIGNATORIES.map(name => {
    const dbUser = dbUsers.find(u => u.name === name)
    return {
      id: dbUser?.id || name.replace(/ /g, '_'),
      name: name,
      email: dbUser?.email || "Official Signatory",
      signatureUrl: dbUser?.signatureUrl || null
    }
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
