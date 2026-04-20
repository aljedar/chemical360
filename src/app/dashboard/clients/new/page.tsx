import { ClientForm } from "@/components/clients/client-form"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NewClientPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/clients">
          <Button variant="ghost" size="icon" className="rounded-none">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight uppercase">New Client Registration</h2>
          <p className="text-muted-foreground uppercase text-[10px] tracking-widest font-bold mt-1 underline decoration-primary underline-offset-4">Create corporate account for manufacturing pipeline</p>
        </div>
      </div>

      <div className="border border-border bg-card p-8 rounded-none">
        <ClientForm />
      </div>
    </div>
  )
}
