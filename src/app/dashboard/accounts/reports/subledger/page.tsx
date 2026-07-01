import { PageHeader } from "@/components/layout/page-header"
import { SubledgerClient } from "./subledger-client"
import { Building2 } from "lucide-react"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Subledger Report",
}

export default async function SubledgerPage() {
  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 ease-out">
      <div className="flex items-center gap-6">
        <div className="w-16 h-16 rounded-[2rem] bg-[#17686F]/10 flex items-center justify-center flex-shrink-0">
          <Building2 className="w-8 h-8 text-[#17686F]" />
        </div>
        <div>
          <h2 className="text-2xl font-black tracking-tight text-[#1D3534]">Subledger Report</h2>
          <p className="text-slate-500 font-medium">View detailed subledger summaries across all accounts</p>
        </div>
      </div>

      <SubledgerClient />
    </div>
  )
}
