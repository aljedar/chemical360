"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  PauseCircle, 
  Ban, 
  FileSignature, 
  MessageSquare,
  ArrowRight
} from "lucide-react"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { updateSupplierStatus, approveSupplier } from "@/app/actions/supplier"
import { cn } from "@/lib/utils"

interface StatusActionDialogProps {
  supplier: any
}

export function StatusActionDialog({ supplier }: StatusActionDialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [targetStatus, setTargetStatus] = React.useState<string>("")
  const [notes, setNotes] = React.useState("")
  const [auditRef, setAuditRef] = React.useState(supplier?.auditReferenceNo || "")
  const router = useRouter()

  React.useEffect(() => {
    if (open) {
      setAuditRef(supplier?.auditReferenceNo || "")
    }
  }, [open, supplier])

  const handleStatusChange = async () => {
    if (!targetStatus || !notes) {
      toast.error("Please provide a status and a trace note")
      return
    }

    setIsSubmitting(true)
    try {
      let result
      if (targetStatus === "ACTIVE") {
        if (!auditRef) {
          toast.error("Audit Reference N° is mandatory for approval")
          setIsSubmitting(false)
          return
        }
        result = await approveSupplier(supplier.id, auditRef, notes)
      } else {
        result = await updateSupplierStatus(supplier.id, targetStatus, notes)
      }

      if (result.success) {
        toast.success("Supplier status updated successfully")
        setOpen(false)
        resetForm()
        router.refresh()
      } else {
        toast.error(result.message || "Failed to update status")
      }
    } catch (error) {
      toast.error("An unexpected error occurred")
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setTargetStatus("")
    setNotes("")
    setAuditRef("")
  }

  const getActions = () => {
    if (supplier.status === "PENDING_APPROVAL") {
      return [
        { id: "ACTIVE", label: "Approve Vendor", icon: ShieldCheck, color: "text-emerald-500", bg: "hover:bg-emerald-50" },
        { id: "ON_TRIAL", label: "Set On Trial", icon: ArrowRight, color: "text-indigo-500", bg: "hover:bg-indigo-50" },
        { id: "REJECTED", label: "Reject Candidate", icon: XCircle, color: "text-rose-500", bg: "hover:bg-rose-50" },
      ]
    }
    if (supplier.status === "ON_TRIAL") {
      return [
        { id: "ACTIVE", label: "Approve Vendor", icon: ShieldCheck, color: "text-emerald-500", bg: "hover:bg-emerald-50" },
        { id: "REJECTED", label: "Reject Candidate", icon: XCircle, color: "text-rose-500", bg: "hover:bg-rose-50" },
      ]
    }
    if (supplier.status === "ACTIVE") {
      return [
        { id: "ON_HOLD", label: "Put On Hold", icon: PauseCircle, color: "text-orange-500", bg: "hover:bg-orange-50" },
        { id: "BLOCKED", label: "Block Vendor", icon: Ban, color: "text-slate-500", bg: "hover:bg-slate-50" },
      ]
    }
    return [
      { id: "ACTIVE", label: "Re-Activate", icon: CheckCircle2, color: "text-emerald-500", bg: "hover:bg-emerald-50" },
    ]
  }

  const actions = getActions()

  const currentReason = React.useMemo(() => {
    if (supplier.status === "ACTIVE" || supplier.status === "PENDING_APPROVAL") return null
    const log = supplier.auditLogs?.find((l: any) => l.toStatus === supplier.status)
    return log?.notes
  }, [supplier])

  return (
    <Dialog open={open} onOpenChange={(val) => {
      setOpen(val)
      if (!val) resetForm()
    }}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all rounded-lg">
          <FileSignature className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-slate-50 p-6 border-b border-slate-100">
          <h2 className="text-xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Update Status
          </h2>
          <p className="text-xs font-bold text-slate-400 mt-1 uppercase tracking-widest">
            Supplier: {supplier.name}
          </p>
        </div>

        {currentReason && (
          <div className={cn(
            "mx-6 mt-6 p-4 rounded-2xl border flex flex-col gap-2 shadow-sm animate-in fade-in slide-in-from-top-2 duration-500",
            supplier.status === "ON_HOLD" 
              ? "bg-amber-50/50 border-amber-100 text-amber-700" 
              : "bg-rose-50/50 border-rose-100 text-rose-700"
          )}>
            <div className="flex items-center gap-2">
              <AlertTriangle className={cn("h-3.5 w-3.5", supplier.status === "ON_HOLD" ? "text-amber-500" : "text-rose-500")} />
              <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Reason for current status</span>
            </div>
            <p className="text-xs font-bold italic leading-relaxed pl-5.5 border-l-2 ml-1.5 border-current/10">
              "{currentReason}"
            </p>
          </div>
        )}

        <div className="p-6 space-y-6">
          {!targetStatus ? (
            <div className="grid grid-cols-1 gap-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1 mb-1">Select Action</Label>
              {actions.map((action) => (
                <button
                  key={action.id}
                  onClick={() => setTargetStatus(action.id)}
                  className={cn(
                    "flex items-center gap-3 w-full p-4 rounded-2xl border border-slate-100 transition-all group",
                    action.bg
                  )}
                >
                  <div className={cn("h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center group-hover:scale-110 transition-transform", action.color)}>
                    <action.icon className="h-5 w-5" />
                  </div>
                  <span className="font-bold text-slate-700">{action.label}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between border border-slate-100">
                <div className="flex items-center gap-3">
                   <div className="h-8 w-8 rounded-lg bg-white flex items-center justify-center border border-slate-100">
                      {React.createElement(actions.find(a => a.id === targetStatus)?.icon || CheckCircle2, { className: cn("h-4 w-4", actions.find(a => a.id === targetStatus)?.color) })}
                   </div>
                   <span className="text-sm font-bold text-slate-700">{actions.find(a => a.id === targetStatus)?.label}</span>
                </div>
                <button onClick={() => setTargetStatus("")} className="text-[10px] font-black text-[#17686F] hover:underline uppercase tracking-tighter">Change</button>
              </div>

              {targetStatus === "ACTIVE" && (
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1 flex items-center gap-2">
                    <ShieldCheck className="h-3 w-3 text-emerald-500" /> Audit Reference N° <span className="text-rose-500">*</span>
                  </Label>
                  <Input 
                    placeholder="e.g. AUD-2024-001" 
                    value={auditRef}
                    onChange={(e) => setAuditRef(e.target.value)}
                    disabled={!!supplier?.auditReferenceNo}
                    className={cn(
                      "h-12 rounded-xl border-slate-100 font-medium focus:ring-[#17686F]/20",
                      supplier?.auditReferenceNo && "bg-slate-50 text-slate-400 cursor-not-allowed"
                    )}
                  />
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <MessageSquare className="h-3 w-3 text-[#17686F]" /> Trace Note <span className="text-rose-500">*</span>
                  </Label>
                  <span className={cn("text-[9px] font-black tracking-tighter", notes.length === 30 ? "text-rose-500" : "text-slate-400")}>
                    {notes.length}/30
                  </span>
                </div>
                <Textarea 
                  placeholder="Explain the reason (max 30 letters)..." 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value.slice(0, 30))}
                  maxLength={30}
                  className="min-h-[80px] rounded-xl border-slate-100 font-medium focus:ring-[#17686F]/20 resize-none"
                />
                <p className="text-[9px] text-slate-400 font-bold">This concise note will be saved in the audit history.</p>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button 
                  variant="ghost" 
                  onClick={() => setTargetStatus("")}
                  className="flex-1 h-12 rounded-xl font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 transition-all"
                >
                  Back
                </Button>
                <Button 
                  onClick={handleStatusChange}
                  disabled={isSubmitting}
                  className={cn(
                    "flex-[2] h-12 rounded-xl text-white font-black shadow-lg transition-all active:scale-95 gap-2",
                    targetStatus === "ACTIVE" ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20" : "bg-[#17686F] hover:bg-[#07292A] shadow-[#17686F]/20"
                  )}
                >
                  {isSubmitting ? "Updating..." : "Confirm Update"}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
