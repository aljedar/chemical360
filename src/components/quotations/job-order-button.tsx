"use client"
import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { createJobOrderFromQuotation } from "@/app/actions/quotation"
import { Briefcase, Loader2, CheckCircle2 } from "lucide-react"
import { toast } from "sonner"

export function JobOrderButton({ 
  quotationId, 
  hasJobOrder, 
  isClientApproved 
}: { 
  quotationId: string; 
  hasJobOrder: boolean;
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

  if (hasJobOrder) {
    return (
      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-100 text-emerald-600 text-[9px] font-black uppercase tracking-widest">
        <CheckCircle2 className="h-3 w-3" />
        JO Created
      </div>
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
