import { Suspense } from "react"
import { getSuppliers } from "@/app/actions/supplier"
import { SupplierTable } from "@/components/suppliers/supplier-table"
import { NewSupplierDialog } from "@/components/suppliers/new-supplier-dialog"
import { Plus, Users, ShieldCheck, Clock } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"

export const dynamic = "force-dynamic"

export default async function SuppliersPage() {
  const [approvedVendors, candidates] = await Promise.all([
    getSuppliers("APPROVED"),
    getSuppliers("CANDIDATE")
  ])

  return (
    <div className="p-8 space-y-12 pb-24">
      <PageHeader 
        tagline="Supplier Management & AVL"
        title="Vendor Registry"
        description="Register new candidates, perform audits, and manage your approved vendor list (AVL)."
        icon={Users}
      >
        <NewSupplierDialog />
      </PageHeader>

      {/* APPROVED VENDOR LIST */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Approved Vendor List (AVL)</h2>
            <p className="text-sm text-slate-500">Currently active and qualified suppliers for procurement.</p>
          </div>
        </div>
        
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
          <SupplierTable suppliers={approvedVendors} type="APPROVED" />
        </div>
      </section>

      {/* CANDIDATE LIST */}
      <section className="space-y-6">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Supplier Candidate List</h2>
            <p className="text-sm text-slate-500">Vendors pending audit or on trial status.</p>
          </div>
        </div>
        
        <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50 overflow-hidden">
          <SupplierTable suppliers={candidates} type="CANDIDATE" />
        </div>
      </section>
    </div>
  )
}
