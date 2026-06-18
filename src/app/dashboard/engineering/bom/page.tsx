import { Calculator, Construction } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"

export default function BOMPage() {
  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Product Engineering"
        title="Formulas / BOM"
        description="Manage Bill of Materials, recipes, and manufacturing formulas."
        icon={Calculator}
      />

      <div className="flex flex-col items-center justify-center py-32 text-center bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20">
        <div className="bg-blue-50 text-blue-600 p-6 rounded-full mb-6">
          <Construction className="h-16 w-16" />
        </div>
        <h2 className="text-3xl font-bold text-[#0f5156] mb-4">Module Under Construction</h2>
        <p className="text-slate-500 max-w-lg">
          The BOM & Formulas module is currently in development. This area will allow you to define raw material requirements, manage multi-level BOMs, and estimate production costs.
        </p>
        <p className="text-slate-400 text-sm mt-8">
          Please contact the engineering team for timeline updates.
        </p>
      </div>
    </div>
  )
}
