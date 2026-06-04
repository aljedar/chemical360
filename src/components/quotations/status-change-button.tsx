import { CheckCircle2, XCircle, Clock, RefreshCw, LucideIcon } from "lucide-react"

const statusIcons: Record<string, LucideIcon> = {
  SENT: Clock,
  APPROVED: CheckCircle2,
  REJECTED: XCircle,
  MODIFIED: RefreshCw,
  AWAITING_APPROVAL: Clock,
  SENT_FOR_APPROVAL: Clock,
  DRAFT: Clock,
}

const statusStyle: Record<string, string> = {
  DRAFT: "text-slate-500 border-slate-200 bg-slate-50",
  AWAITING_APPROVAL: "text-amber-600 border-amber-200 bg-amber-50",
  SENT_FOR_APPROVAL: "text-amber-600 border-amber-200 bg-amber-50",
  APPROVED: "text-emerald-700 border-emerald-200 bg-emerald-50",
  REJECTED: "text-rose-600 border-rose-200 bg-rose-50",
  SENT: "text-indigo-600 border-indigo-200 bg-indigo-50",
}

const statusLabels: Record<string, string> = {
  DRAFT: "Draft",
  AWAITING_APPROVAL: "Awaiting Approval",
  SENT_FOR_APPROVAL: "Awaiting Approval",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SENT: "Transmitted",
}

export function StatusChangeBadge({ currentStatus }: { currentStatus: string }) {
  const Icon = statusIcons[currentStatus] || Clock

  return (
    <div
      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-[9px] font-black uppercase tracking-widest ${statusStyle[currentStatus] || 'text-muted-foreground border-border'}`}
    >
      <Icon className="h-3 w-3" />
      {statusLabels[currentStatus] || currentStatus}
    </div>
  )
}
