"use client"
import React from "react"
import { Box, Loader2, User } from "lucide-react"
import { assignJobOrderLead } from "@/app/actions/job-order"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from "sonner"

export function AssignLeadDropdown({
  joId,
  currentAssignedId,
  currentAssignedName,
  employees
}: {
  joId: string
  currentAssignedId: string | null
  currentAssignedName: string | null
  employees: { id: string, name: string, department: string }[]
}) {
  const [isPending, setIsPending] = React.useState(false)

  async function handleAssign(employeeId: string) {
    if (employeeId === currentAssignedId) return
    setIsPending(true)
    try {
      await assignJobOrderLead(joId, employeeId === "UNASSIGNED" ? "" : employeeId)
      toast.success("Lead assigned successfully")
    } catch (error) {
      toast.error("Failed to assign lead")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="p-6 bg-slate-900 text-white space-y-2 rounded-[2rem] shadow-xl">
      <label className="text-[9px] text-slate-400 font-black uppercase tracking-[0.4em] block">Assigned Lead</label>
      <div className="flex items-center gap-4 relative">
        {isPending ? <Loader2 className="h-5 w-5 text-[#17686F] animate-spin" /> : <Box className="h-5 w-5 text-[#17686F]" />}
        <Select 
          disabled={isPending}
          value={currentAssignedId || "UNASSIGNED"} 
          onValueChange={handleAssign}
        >
          <SelectTrigger className="border-0 bg-transparent p-0 h-auto text-lg font-black uppercase tracking-tighter text-white hover:bg-transparent focus:ring-0 shadow-none">
            <SelectValue placeholder="UNASSIGNED" />
          </SelectTrigger>
          <SelectContent className="bg-slate-900 border border-slate-800 text-white">
             <SelectItem value="UNASSIGNED" className="text-slate-400 font-bold focus:bg-slate-800 focus:text-white">UNASSIGNED</SelectItem>
             {employees.map(emp => (
               <SelectItem key={emp.id} value={emp.id} className="font-bold focus:bg-slate-800 focus:text-white">
                 <div className="flex items-center gap-2">
                   <User className="h-3 w-3 text-[#17686F]" />
                   {emp.name}
                 </div>
               </SelectItem>
             ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
