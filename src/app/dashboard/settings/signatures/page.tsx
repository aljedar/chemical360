import { PageHeader } from "@/components/layout/page-header"
import { Settings, PenTool } from "lucide-react"
import { SignaturesManager } from "./signatures-manager"
import { OFFICIAL_SIGNATORIES } from "@/components/signatures/signature-selector"

export const dynamic = 'force-dynamic'

export default function SignaturesPage() {
  const users = OFFICIAL_SIGNATORIES.map(name => ({
    id: name.replace(/ /g, '_'),
    name: name,
    email: "Official Signatory"
  }))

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
