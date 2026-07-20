"use client"
import * as Popover from "@radix-ui/react-popover"
import { useState, useTransition } from "react"
import { updateQuotationClientResponse } from "@/app/actions/quotation"
import { Clock, CheckCircle2, XCircle, ChevronDown } from "lucide-react"

const RESPONSES = [
  { value: "PENDING", label: "Pending", icon: Clock, color: "text-slate-600 border-slate-200 bg-slate-50" },
  { value: "APPROVED", label: "Approved", icon: CheckCircle2, color: "text-emerald-600 border-emerald-200 bg-emerald-50" },
  { value: "REJECTED", label: "Rejected", icon: XCircle, color: "text-rose-600 border-rose-200 bg-rose-50" },
]

export function ClientResponseBadge({ quotationId, currentResponse, isEditable }: { quotationId: string; currentResponse: string | null; isEditable: boolean }) {
  const [open, setOpen] = useState(false)
  const [isPending, startTransition] = useTransition()
  
  const activeResponse = RESPONSES.find(r => r.value === (currentResponse || "PENDING")) || RESPONSES[0]
  const Icon = activeResponse.icon

  const [poNumber, setPoNumber] = useState("")
  const [showPoInput, setShowPoInput] = useState(false)

  const handleChange = (newResponse: string) => {
    if (!quotationId || newResponse === currentResponse) { setOpen(false); return }
    
    if (newResponse === "APPROVED") {
      setShowPoInput(true)
      return
    }

    submitResponse(newResponse)
  }

  const submitResponse = (response: string, po?: string) => {
    startTransition(async () => {
      await updateQuotationClientResponse(quotationId, response, po)
      setOpen(false)
      setShowPoInput(false)
      setPoNumber("")
    })
  }

  if (!isEditable) {
    return (
      <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest text-slate-400 border-slate-200 bg-slate-50 opacity-60 grayscale`}>
        <Icon className="h-3 w-3" />
        {activeResponse.label}
      </div>
    )
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          disabled={isPending}
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-[9px] font-black uppercase tracking-widest transition-all hover:shadow-sm active:scale-95 disabled:opacity-50 ${activeResponse.color}`}
        >
          <Icon className="h-3 w-3" />
          {isPending ? "..." : activeResponse.label}
          <ChevronDown className="h-2.5 w-2.5 opacity-40 ml-0.5" />
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content 
          sideOffset={5} 
          align="start" 
          className="z-50 bg-white rounded-2xl border border-slate-100 shadow-2xl min-w-[140px] p-1 animate-in fade-in zoom-in duration-150"
        >
          {!showPoInput ? (
            RESPONSES.map(({ value, label, icon: StatusIcon }) => (
              <button
                key={value}
                onClick={() => handleChange(value)}
                className={`flex items-center gap-3 w-full px-4 py-2.5 text-[9px] font-black uppercase tracking-[0.2em] text-left transition-all rounded-xl hover:bg-slate-50 ${value === currentResponse ? 'bg-slate-50 text-[#17686F]' : 'text-slate-400'}`}
              >
                <StatusIcon className={`h-3 w-3 ${value === "APPROVED" ? "text-emerald-500" : value === "REJECTED" ? "text-rose-500" : "text-slate-500"}`} />
                {label}
              </button>
            ))
          ) : (
            <div className="p-3 flex flex-col gap-2">
              <label className="text-[9px] font-black uppercase tracking-widest text-slate-500">Enter Client PO Number</label>
              <input 
                type="text" 
                placeholder="e.g. PO-12345"
                value={poNumber}
                onChange={(e) => setPoNumber(e.target.value)}
                className="h-8 rounded-lg border border-slate-200 text-xs px-2 focus:ring-1 focus:ring-emerald-500 outline-none w-full bg-slate-50"
              />
              <div className="flex items-center gap-2 mt-2">
                <button 
                  onClick={() => setShowPoInput(false)} 
                  className="flex-1 py-1.5 text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => submitResponse("APPROVED", poNumber)} 
                  className="flex-1 py-1.5 text-[9px] font-bold uppercase tracking-widest bg-emerald-500 text-white hover:bg-emerald-600 rounded-lg disabled:opacity-50"
                  disabled={!poNumber.trim() || isPending}
                >
                  {isPending ? "..." : "Save"}
                </button>
              </div>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
