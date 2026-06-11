"use client"

import * as React from "react"
import { format } from "date-fns"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Lock, Unlock, Plus } from "lucide-react"
import { togglePeriodStatus, createAccountingPeriod } from "@/app/actions/periods"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { useRouter } from "next/navigation"

export function PeriodsClient({ 
  initialPeriods 
}: { 
  initialPeriods: any[]
}) {
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [showAdd, setShowAdd] = React.useState(false)
  
  // New Period State
  const [name, setName] = React.useState("")
  const [startDate, setStartDate] = React.useState("")
  const [endDate, setEndDate] = React.useState("")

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
                placeholder="e.g. FY 2026, Q1 2026, Jan 2026"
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
                <TableHead className="text-right font-black text-slate-500 uppercase tracking-widest text-[10px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {initialPeriods.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-slate-400 font-medium">No periods configured. Books are universally open.</TableCell>
                </TableRow>
              ) : (
                initialPeriods.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      {row.status === "OPEN" ? (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-600 border-emerald-200 gap-1"><Unlock className="h-3 w-3"/> Open</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-100 text-slate-500 border-slate-200 gap-1"><Lock className="h-3 w-3"/> Closed</Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-bold text-slate-900">{row.name}</TableCell>
                    <TableCell className="text-slate-600 font-medium">
                      {format(new Date(row.startDate), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-slate-600 font-medium">
                      {format(new Date(row.endDate), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        className={`h-8 font-bold text-xs uppercase tracking-wider ${row.status === "OPEN" ? 'text-red-500 hover:text-red-600 hover:bg-red-50' : 'text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50'}`}
                        onClick={() => handleToggle(row.id, row.status)} 
                        disabled={isSubmitting}
                      >
                        {row.status === "OPEN" ? "Lock Period" : "Unlock Period"}
                      </Button>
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
