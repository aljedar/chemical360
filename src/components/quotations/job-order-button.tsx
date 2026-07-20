"use client"
import { useTransition, useState } from "react"
import { Button } from "@/components/ui/button"
import { createJobOrderFromQuotation } from "@/app/actions/quotation"
import { Briefcase, Loader2, CheckCircle2, Check } from "lucide-react"
import { toast } from "sonner"
import Link from "next/link"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

const STANDARD_CHECKPOINTS = [
  "Material Preparation",
  "Primary Fabrication",
  "Finishing & Assembly",
  "Surface Treatment",
  "Sub-Contracting",
  "Quality Assurance Review",
  "Packaging & Dispatch Ready"
]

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
  const [open, setOpen] = useState(false)
  const [checkpoints, setCheckpoints] = useState<string[]>(STANDARD_CHECKPOINTS)

  const handleCreate = () => {
    startTransition(async () => {
      try {
        await createJobOrderFromQuotation(quotationId, checkpoints)
        toast.success("Job Order created successfully")
        setOpen(false)
      } catch (error: unknown) {
        toast.error((error as Error).message || "Failed to create Job Order")
      }
    })
  }

  if (!isClientApproved) {
    return (
      <div className="group relative inline-block text-center">
        <Button
          size="sm"
          variant="outline"
          disabled
          className="h-8 rounded-lg border-slate-200 text-slate-400 text-[9px] font-black uppercase tracking-widest gap-2 bg-slate-50 opacity-50 cursor-not-allowed"
          onClick={(e) => e.stopPropagation()}
        >
          <Briefcase className="h-3 w-3" />
          Create JO
        </Button>
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-max max-w-[200px] whitespace-normal bg-slate-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity z-10 pointer-events-none">
          Awaiting client approval before production can begin
        </div>
      </div>
    )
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="h-8 rounded-lg border-[#17686F] text-[#17686F] hover:bg-[#17686F] hover:text-white text-[9px] font-black uppercase tracking-widest gap-2 bg-transparent transition-all shadow-sm shadow-[#17686F]/5"
          onClick={(e) => e.stopPropagation()}
        >
          <Briefcase className="h-3 w-3" />
          Create JO
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-white border-slate-100 max-w-md">
        <DialogHeader>
          <DialogTitle className="text-sm font-black text-slate-800 uppercase tracking-widest">
            Select Checkpoints
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-4 border-t border-slate-100">
          <p className="text-xs text-slate-500 font-medium">
            Select the manufacturing checkpoints required for this Job Order. Only these will be tracked for completion.
          </p>
          <div className="flex flex-wrap gap-2">
            {STANDARD_CHECKPOINTS.map((checkpoint) => {
              const isSelected = checkpoints.includes(checkpoint)
              return (
                <button
                  type="button"
                  key={checkpoint}
                  onClick={() => {
                    const newValue = isSelected
                      ? checkpoints.filter(c => c !== checkpoint)
                      : [...checkpoints, checkpoint]
                    setCheckpoints(newValue)
                  }}
                  className={cn(
                    "h-8 px-4 text-[9px] font-bold uppercase tracking-widest rounded-full transition-all border",
                    isSelected 
                      ? "bg-[#17686F] text-white border-[#17686F] shadow-md shadow-[#17686F]/20"
                      : "bg-white text-slate-500 border-slate-200 hover:border-[#17686F]/30 hover:bg-[#17686F]/5"
                  )}
                >
                  {checkpoint}
                </button>
              )
            })}
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            className="rounded-xl h-10 border-slate-200 text-slate-600 font-bold text-[10px] uppercase tracking-widest hover:bg-slate-50"
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            onClick={handleCreate}
            disabled={isPending}
            className="rounded-xl h-10 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase tracking-widest text-[10px] px-6 shadow-lg shadow-[#17686F]/20 flex items-center gap-2 border-0 transition-all"
          >
            {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
            Confirm & Create
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
