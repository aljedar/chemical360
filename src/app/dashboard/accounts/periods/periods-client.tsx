"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Lock, Unlock, Plus, Pencil, Check, X, RefreshCw } from "lucide-react"
import { togglePeriodStatus, createAccountingPeriod, renamePeriod } from "@/app/actions/periods"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

type Period = {
  id: string
  name: string
  startDate: Date
  endDate: Date
  status: string
  journalCount: number
}

export function PeriodsClient({
  initialPeriods
}: {
  initialPeriods: Period[]
}) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [showAdd, setShowAdd] = React.useState(false)
  
  // New Period State
  const [name, setName]         = React.useState("")
  const [startDate, setStartDate] = React.useState("")
  const [endDate, setEndDate]   = React.useState("")

  // Rename state: maps period id → draft name string
  const [renamingId, setRenamingId]     = React.useState<string | null>(null)
  const [renameDraft, setRenameDraft]   = React.useState("")

  const router = useRouter()

  const handleToggle = async (id: string, currentStatus: string) => {
    try {
      setIsSubmitting(true)
      await togglePeriodStatus(id, currentStatus)
      toast.success(`Period marked as ${currentStatus === "OPEN" ? "CLOSED" : "OPEN"}`)
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to update period")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleAdd = async () => {
    if (!name || !startDate || !endDate) {
      toast.error("Please fill in all fields");
      return;
    }
    try {
      setIsSubmitting(true)
      await createAccountingPeriod({
        name,
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      })
      toast.success("Accounting Period created")
      setShowAdd(false)
      setName("")
      setStartDate("")
      setEndDate("")
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to create period")
    } finally {
      setIsSubmitting(false)
    }
  }

  const startRename = (row: Period) => {
    setRenamingId(row.id)
    setRenameDraft(row.name)
  }

  const cancelRename = () => {
    setRenamingId(null)
    setRenameDraft("")
  }

  const confirmRename = async (id: string) => {
    try {
      setIsSubmitting(true)
      await renamePeriod(id, renameDraft)
      toast.success("Period renamed")
      setRenamingId(null)
      router.refresh()
    } catch (error: any) {
      toast.error(error.message || "Failed to rename period")
    } finally {
      setIsSubmitting(false)
    }
  }

  const fmtDate = (d: Date) => new Date(d).toLocaleDateString("en-GB")

  return (
    <div className="space-y-6">
      
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-black text-slate-900 tracking-tight flex items-center gap-2">
              Financial Periods
            </h3>
            <p className="text-xs text-slate-500 mt-1 font-medium">Manage lock dates for accounting books.</p>
          </div>
          <Button 
            onClick={() => setShowAdd(!showAdd)}
            variant={showAdd ? "outline" : "default"}
            className={!showAdd ? "bg-[#17686F] hover:bg-[#125358] text-white" : ""}
          >
            {showAdd ? "Cancel" : <><Plus className="h-4 w-4 mr-2" /> New Period</>}
          </Button>
        </div>
        
        {showAdd && (
          <div className="p-6 bg-slate-50/50 border-b border-slate-100 flex items-end gap-4">
            <div className="flex-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">Period Name</label>
              <input 
                type="text" 
                placeholder="e.g. Q1 2026 or July 2026"
                value={name} 
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div className="flex-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">Start Date</label>
              <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div className="flex-1">
              <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1 block">End Date</label>
              <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <Button onClick={handleAdd} disabled={isSubmitting} className="bg-slate-900 hover:bg-slate-800 text-white font-bold h-10">
              Create
            </Button>
          </div>
        )}

        <div className="p-4">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Status</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Period Name</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">Start Date</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px]">End Date</TableHead>
                <TableHead className="font-black text-slate-500 uppercase tracking-widest text-[10px] text-center">Journal Entries</TableHead>
                <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialPeriods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-slate-400 font-medium">No periods configured. Books are universally open.</TableCell>
                </TableRow>
              ) : (
                initialPeriods.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      {row.status === "OPEN" ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 gap-1"><Unlock className="h-3 w-3"/>Open</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-100 text-slate-500 border-slate-200 gap-1"><Lock className="h-3 w-3"/>Closed</Badge>
                      )}
                    </TableCell>

                    {/* Period name — inline rename */}
                    <TableCell className="font-bold text-slate-900">
                      {renamingId === row.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            autoFocus
                            value={renameDraft}
                            onChange={e => setRenameDraft(e.target.value)}
                            onKeyDown={e => { if (e.key === "Enter") confirmRename(row.id); if (e.key === "Escape") cancelRename(); }}
                            className="bg-white border border-[#17686F]/40 rounded-lg px-2 py-1 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20 w-44"
                          />
                          <button onClick={() => confirmRename(row.id)} disabled={isSubmitting} className="text-emerald-600 hover:text-emerald-700 transition-colors">
                            <Check className="h-4 w-4" />
                          </button>
                          <button onClick={cancelRename} className="text-slate-400 hover:text-slate-600 transition-colors">
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 group">
                          <span>{row.name}</span>
                          <button
                            onClick={() => startRename(row)}
                            className="opacity-0 group-hover:opacity-70 hover:!opacity-100 text-slate-400 hover:text-[#17686F] transition-all"
                            title="Rename period"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}
                    </TableCell>

                    <TableCell className="text-slate-600 font-medium tabular-nums">
                      {fmtDate(row.startDate)}
                    </TableCell>
                    <TableCell className="text-slate-600 font-medium tabular-nums">
                      {fmtDate(row.endDate)}
                    </TableCell>

                    {/* Journal count badge */}
                    <TableCell className="text-center">
                      <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-black ${
                        row.journalCount > 0 ? "bg-[#17686F]/10 text-[#17686F]" : "bg-slate-100 text-slate-400"
                      }`}>
                        {row.journalCount}
                      </span>
                    </TableCell>

                    {/* Actions */}
                    <TableCell className="text-right">
                      <div className="flex items-center gap-1 justify-end">
                        {/* Lock / Reopen */}
                        {row.status === "OPEN" ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 font-bold text-xs uppercase tracking-wider text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => handleToggle(row.id, row.status)}
                            disabled={isSubmitting}
                          >
                            <Lock className="h-3 w-3 mr-1" />
                            Lock Period
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="h-8 font-bold text-xs uppercase tracking-wider text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                            onClick={() => handleToggle(row.id, row.status)}
                            disabled={isSubmitting}
                            title="Admin only — reopen this period"
                          >
                            <RefreshCw className="h-3 w-3 mr-1" />
                            Reopen
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
