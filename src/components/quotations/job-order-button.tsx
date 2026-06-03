"use client"
import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { createJobOrderFromQuotation } from "@/app/actions/quotation"
import { Briefcase, Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"

export function JobOrderButton({ 
  quotationId, 
  jobOrder, 
  isClientApproved 
}: { 
  quotationId: string; 
  jobOrder: { id: string, jobOrderNumber?: string | null } | null;
  isClientApproved: boolean 
}) {
  const [isPending, startTransition] = useTransition()

  const handleCreate = () => {
    startTransition(async () => {
      try {
        await createJobOrderFromQuotation(quotationId)
        toast.success("Job Order created successfully")
      } catch (error: unknown) {
        toast.error((error as Error).message || "Failed to create Job Order")
      }
    })
  }

  if (jobOrder) {
    const joNumber = jobOrder.jobOrderNumber || `JO-${jobOrder.id.slice(0, 8).toUpperCase()}`
    return (
      <Link href={`/dashboard/job-orders/${jobOrder.id}`} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 text-[9px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-colors cursor-pointer">
        <CheckCircle2 className="h-3 w-3" />
        {joNumber}
      </Link>
    )
  }

  if (!isClientApproved) {
    return (
      <div className="text-[9px] font-bold text-slate-300 uppercase tracking-widest px-2 opacity-50">
        Waiting Approval
      </div>
    )
  }

  return (
    <Button
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={handleCreate}
      className="h-8 rounded-lg border-[#17686F] text-[#17686F] hover:bg-[#17686F] hover:text-white text-[9px] font-black uppercase tracking-widest gap-2 bg-transparent transition-all shadow-sm shadow-[#17686F]/5"
    >
      {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Briefcase className="h-3 w-3" />}
      Create JO
    </Button>
  )
}
