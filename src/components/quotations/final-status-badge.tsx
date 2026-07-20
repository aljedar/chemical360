"use client"
import * as Popover from "@radix-ui/react-popover"
import { useState, useTransition } from "react"
import { updateQuotationFinalStatus } from "@/app/actions/quotation"
import { Clock, Send, ChevronDown, CheckCircle2 } from "lucide-react"

const FINAL_STATUSES = [
  { value: "PENDING", label: "Pending", icon: Clock, color: "text-rose-600 border-rose-200 bg-rose-50" },
  { value: "SENT", label: "Sent to Client", icon: Send, color: "text-emerald-600 border-emerald-200 bg-emerald-50" },
  { value: "WON", label: "Won", icon: CheckCircle2, color: "text-indigo-600 border-indigo-200 bg-indigo-50" },
]

export function FinalStatusBadge({ quotationId, currentStatus, isEditable }: { quotationId: string; currentStatus: string; isEditable: boolean }) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  
  const activeStatus = FINAL_STATUSES.find(s => s.value === (currentStatus || "PENDING")) || FINAL_STATUSES[0]
  const Icon = activeStatus.icon

  const handleChange = (newStatus: string) => {
    if (newStatus === currentStatus) { setOpen(false); return }
    startTransition(async () => {
      await updateQuotationFinalStatus(quotationId, newStatus)
      setOpen(false)
    })
  }

  if (!isEditable) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest ${activeStatus.color}`}>
        <Icon className="h-3 w-3" />
        {activeStatus.label}
      </div>
    )
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          disabled={isPending}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all hover:shadow-sm active:scale-95 disabled:opacity-50 ${activeStatus.color}`}
        >
          <Icon className="h-3 w-3" />
          {isPending ? "..." : activeStatus.label}
          <ChevronDown className="h-2.5 w-2.5 opacity-40 ml-0.5" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content 
          sideOffset={5} 
          align="start" 
          className="z-50 bg-white rounded-2xl border border-slate-100 shadow-2xl min-w-[140px] p-1 animate-in fade-in zoom-in duration-150"
        >
          {FINAL_STATUSES.filter(s => s.value !== "WON").map(({ value, label, icon: StatusIcon }) => (
            <button
              key={value}
              onClick={() => handleChange(value)}
              className={`flex items-center gap-3 w-full px-4 py-2.5 text-[9px] font-black uppercase tracking-[0.2em] text-left transition-all rounded-xl hover:bg-slate-50 ${value === currentStatus ? 'bg-slate-50 text-[#17686F]' : 'text-slate-400'}`}
            >
              <StatusIcon className={`h-3 w-3 ${value === "SENT" ? "text-emerald-500" : "text-rose-500"}`} />
              {label}
            </button>
          ))}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
