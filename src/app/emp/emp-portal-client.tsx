"use client"

import { useState } from "react"
import { signOut } from "next-auth/react"
import {
  User,
  Calendar,
  Clock,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  FileCheck,
  LogOut,
  Plus,
  Shield,
  CreditCard,
  Building,
  HeartPulse,
  Send,
  Loader2,
  X,
  AlertCircle,
  Download
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SignaturePad } from "@/components/ui/signature-pad"
import { toast } from "sonner"
import { submitEmployeeLeaveRequest, cancelEmployeeLeaveRequest } from "@/app/actions/hr"

interface EmpPortalClientProps {
  initialData: {
    employee: any
    balances: {
      carriedOver: number
      baseAnnual: number
      totalAvailableAnnual: number
      usedAnnual: number
      usedSick: number
      usedUnpaid: number
      warningLeaveDays: number
      sickEntitlement: number
      remainingSick: number
      remainingAnnual: number
      accruedTotalToDate?: number
      completedMonths?: number
      tenureYear?: number
      isProbationLocked?: boolean
      monthsUntilProbationUnlock?: number
      expiredLeaveDays?: number
      maxCeiling?: number
    }
    leaveRequests: any[]
  }
}

export function EmpPortalClient({ initialData }: EmpPortalClientProps) {
  const [data, setData] = useState(initialData)
  const [isApplyOpen, setIsApplyOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [cancellingId, setCancellingId] = useState<string | null>(null)

  // Form states
  const [leaveType, setLeaveType] = useState("Annual Leave")
  const [startDate, setStartDate] = useState("")
  const [endDate, setEndDate] = useState("")
  const [isHalfDay, setIsHalfDay] = useState(false)
  const [reason, setReason] = useState("")
  const [signatureUrl, setSignatureUrl] = useState<string | null>(null)

  const { employee, balances, leaveRequests } = data

  // Helper for computing days between two date strings (inclusive)
  const calculateDays = (start: string, end: string) => {
    if (!start || !end) return 1
    const d1 = new Date(start)
    const d2 = new Date(end)
    if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return 1
    const diffTime = d2.getTime() - d1.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return diffDays > 0 ? diffDays : 1
  }

  const isSingleDay = Boolean(startDate && endDate && startDate === endDate)
  const rawDays = calculateDays(startDate, endDate)
  const requestedDays = isSingleDay && isHalfDay ? 0.5 : rawDays

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate || !endDate) {
      toast.error("Please select start and end dates.")
      return
    }
    if (!reason.trim()) {
      toast.error("Please provide a reason for your request.")
      return
    }
    if (!signatureUrl) {
      toast.error("Employee signature is required to submit.")
      return
    }

    setIsSubmitting(true)
    try {
      const res = await submitEmployeeLeaveRequest({
        type: leaveType,
        startDate,
        endDate,
        days: requestedDays,
        reason: reason.trim(),
        signatureUrl,
      })

      if (res.success && res.leaveRequest) {
        toast.success("Leave application submitted successfully!")
        setIsApplyOpen(false)
        // Reset form
        setStartDate("")
        setEndDate("")
        setReason("")
        setSignatureUrl(null)
        // Optimistically update request list
        setData((prev) => ({
          ...prev,
          leaveRequests: [res.leaveRequest, ...prev.leaveRequests],
        }))
      } else {
        toast.error(res.message || "Failed to submit leave application.")
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred while submitting.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCancel = async (leaveId: string) => {
    if (!confirm("Are you sure you want to cancel this leave application?")) return

    setCancellingId(leaveId)
    try {
      const res = await cancelEmployeeLeaveRequest(leaveId)
      if (res.success) {
        toast.success("Leave application cancelled.")
        setData((prev) => ({
          ...prev,
          leaveRequests: prev.leaveRequests.filter((l) => l.id !== leaveId),
        }))
      } else {
        toast.error(res.message || "Failed to cancel request.")
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred while cancelling.")
    } finally {
      setCancellingId(null)
    }
  }

  // Calculate days remaining until expiry
  const getExpiryBadge = (dateString?: string | null) => {
    if (!dateString) return <span className="text-slate-400 font-bold">—</span>
    const target = new Date(dateString)
    if (isNaN(target.getTime())) return <span className="text-slate-400 font-bold">—</span>

    const diffDays = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
    const formatted = target.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })

    if (diffDays < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-600 border border-rose-200">
          <AlertCircle className="h-3 w-3" /> Expired ({formatted})
        </span>
      )
    } else if (diffDays <= 30) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-50 text-rose-600 border border-rose-200">
          <AlertTriangle className="h-3 w-3" /> {diffDays}d left ({formatted})
        </span>
      )
    } else if (diffDays <= 60) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="h-3 w-3" /> {diffDays}d left ({formatted})
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3 w-3" /> Valid ({formatted})
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-16">
      {/* Top Navbar */}
      <header className="bg-[#102A2D] text-white border-b border-white/10 sticky top-0 z-30 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-[#17686F] to-emerald-400 flex items-center justify-center font-black text-white text-xs shadow-sm">
              C360
            </div>
            <div>
              <span className="text-xs font-black tracking-widest uppercase text-emerald-400 block leading-tight">
                Staff Self-Service
              </span>
              <h1 className="text-sm font-bold tracking-tight text-white leading-tight">
                CHEMICAL 360 Employee Portal
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-white leading-tight">
                {employee.name} {employee.lastName || ""}
              </p>
              <p className="text-[10px] text-emerald-300 font-mono tracking-wider">
                ID: {employee.internalId || employee.employeeCode}
              </p>
            </div>
            <Button
              onClick={() => signOut({ callbackUrl: "/emp/login" })}
              variant="outline"
              size="sm"
              className="h-9 px-3 rounded-xl border-white/20 bg-white/5 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-400/40 text-slate-200 text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Profile Card & Document Status */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xl shadow-slate-200/30">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-100">
            <div className="flex items-start gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-[#17686F] to-[#102A2D] text-white flex items-center justify-center font-black text-2xl shadow-md shrink-0">
                {employee.name?.[0]}
                {employee.lastName?.[0] || ""}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-black text-[#102A2D]">
                    {employee.name} {employee.lastName || ""}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                    {employee.department || "General"}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-500 mt-1">
                  {employee.designation || "Staff Member"} • {employee.company || "Rockany Construction Chemicals"}
                </p>
                <div className="flex items-center gap-4 mt-2 text-xs text-slate-600 font-mono">
                  <span>Code: <strong>{employee.employeeCode}</strong></span>
                  <span>Internal ID: <strong className="text-[#17686F]">{employee.internalId}</strong></span>
                </div>
              </div>
            </div>

            {/* Quick Action Button */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <Dialog open={isApplyOpen} onOpenChange={setIsApplyOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full sm:w-auto h-12 px-6 rounded-2xl bg-[#17686F] hover:bg-[#135359] text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-[#17686F]/25 flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
                    <Plus className="h-4 w-4" />
                    <span>Apply for Leave / Permission</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-xl w-[95vw] sm:w-full max-h-[90dvh] sm:max-h-[85vh] flex flex-col p-0 rounded-2xl sm:rounded-3xl overflow-hidden bg-white border border-slate-100 shadow-2xl text-slate-800">
                  {/* Fixed Header */}
                  <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 shrink-0 bg-white">
                    <DialogHeader>
                      <DialogTitle className="text-lg sm:text-xl font-black text-slate-900 flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-[#17686F]" />
                        Leave & Permission Application
                      </DialogTitle>
                      <p className="text-xs text-slate-600 font-medium mt-1">
                        Submit an official request to HR. Approved requests are updated automatically.
                      </p>
                    </DialogHeader>
                  </div>

                  {/* Scrollable Form Body */}
                  <form id="leave-application-form" onSubmit={handleApplySubmit} className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5">
                        Leave Type
                      </label>
                      <Select value={leaveType} onValueChange={setLeaveType}>
                        <SelectTrigger className="h-11 rounded-xl bg-slate-50 border-slate-200 text-slate-800 font-bold focus:bg-white text-base sm:text-sm">
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent className="bg-white border-slate-200">
                          <SelectItem value="Annual Leave">Annual Leave (From Accrued Balance)</SelectItem>
                          <SelectItem value="Sick Leave">Sick Leave (Medical Certificate)</SelectItem>
                          <SelectItem value="Emergency Leave">Emergency Leave</SelectItem>
                          <SelectItem value="Permission">Permission (Short Leave / Shift Pass)</SelectItem>
                          <SelectItem value="Unpaid Leave">Unpaid Leave</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Probation lock banner for Annual Leave */}
                    {leaveType === "Annual Leave" && balances.isProbationLocked && (
                      <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl text-xs flex items-start gap-2.5">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <div className="space-y-0.5 text-amber-900 leading-relaxed text-[11px]">
                          <p className="font-bold">6-Month Probation Restricted:</p>
                          <p>
                            Annual leave cannot be taken during the first 6 months of employment. You have accrued{" "}
                            <strong>{balances.accruedTotalToDate || 0} days</strong> so far, which will unlock in{" "}
                            <strong>{balances.monthsUntilProbationUnlock || 0} month(s)</strong>.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5">
                          Start Date
                        </label>
                        <Input
                          type="date"
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          required
                          className="h-11 rounded-xl bg-slate-50 border-slate-200 text-slate-800 font-bold focus:bg-white text-base sm:text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5">
                          End Date
                        </label>
                        <Input
                          type="date"
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          required
                          className="h-11 rounded-xl bg-slate-50 border-slate-200 text-slate-800 font-bold focus:bg-white text-base sm:text-sm"
                        />
                      </div>
                    </div>

                    {/* Half Day Option for Single Date */}
                    {isSingleDay && (
                      <div className="flex items-center justify-between p-3 bg-emerald-50/70 border border-emerald-200/60 rounded-xl text-xs">
                        <div>
                          <span className="font-bold text-emerald-950 block">Single Day Option</span>
                          <span className="text-[11px] text-emerald-700">Quick half-day leave (0.5 day) from balance</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-white p-1 rounded-lg border border-emerald-200">
                          <button
                            type="button"
                            onClick={() => setIsHalfDay(false)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                              !isHalfDay ? "bg-[#17686F] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            Full Day (1)
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsHalfDay(true)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${
                              isHalfDay ? "bg-[#17686F] text-white shadow-sm" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            Half Day (0.5)
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700">Calculated Duration:</span>
                      <span className="font-mono font-black text-[#17686F] text-sm">
                        {requestedDays} Day{requestedDays !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700 mb-1.5">
                        Reason / Purpose of Leave
                      </label>
                      <Textarea
                        rows={3}
                        placeholder="Detail the reason for your leave request..."
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        required
                        className="rounded-xl resize-none bg-slate-50 border-slate-200 text-slate-800 font-medium focus:bg-white p-3 text-base sm:text-sm"
                      />
                    </div>

                    {/* Employee Signature Canvas */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-[11px] font-black uppercase tracking-wider text-slate-700">
                          Employee Digital Signature
                        </label>
                        <span className="text-[10px] text-slate-400 font-bold">Draw with finger or mouse</span>
                      </div>
                      <div className="border border-slate-200 rounded-2xl bg-white p-2">
                        <SignaturePad
                          value={signatureUrl}
                          onChange={(val) => setSignatureUrl(val)}
                        />
                      </div>
                    </div>
                  </form>

                  {/* Sticky Action Footer */}
                  <div className="p-4 sm:p-5 bg-slate-50/95 backdrop-blur-sm border-t border-slate-100 flex items-center justify-end gap-3 shrink-0 z-20">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsApplyOpen(false)}
                      className="h-11 px-4 sm:px-5 rounded-xl font-bold text-xs"
                    >
                      Cancel
                    </Button>
                    <Button
                      form="leave-application-form"
                      type="submit"
                      disabled={isSubmitting}
                      className="h-11 px-5 sm:px-6 rounded-xl bg-[#17686F] hover:bg-[#135359] text-white font-black text-xs uppercase tracking-wider shadow-md flex items-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Submitting...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Submit to HR</span>
                        </>
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Document Countdown Strip (5 Verified UAE Legal Documents) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mt-6">
            {/* 1. Emirates ID */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-slate-400 shrink-0" />
              <div className="overflow-hidden min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Emirates ID
                </span>
                <p className="text-xs font-bold text-slate-700 truncate font-mono mt-0.5">
                  {employee.eid || "—"}
                </p>
                <div className="mt-1">{getExpiryBadge(employee.eidExpiryDate)}</div>
              </div>
            </div>

            {/* 2. Passport */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <Building className="h-5 w-5 text-slate-400 shrink-0" />
              <div className="overflow-hidden min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Passport
                </span>
                <p className="text-xs font-bold text-slate-700 truncate font-mono mt-0.5">
                  {employee.passportId || "—"}
                </p>
                <div className="mt-1">{getExpiryBadge(employee.passportExpiryDate)}</div>
              </div>
            </div>

            {/* 3. Resident Visa */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <Shield className="h-5 w-5 text-slate-400 shrink-0" />
              <div className="overflow-hidden min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Resident Visa
                </span>
                <p className="text-xs font-bold text-slate-700 truncate font-mono mt-0.5">
                  {employee.visaNumber || "—"}
                </p>
                <div className="mt-1">{getExpiryBadge(employee.visaExpiryDate)}</div>
              </div>
            </div>

            {/* 4. Labour Card */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <FileCheck className="h-5 w-5 text-slate-400 shrink-0" />
              <div className="overflow-hidden min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Labour Card
                </span>
                <p className="text-xs font-bold text-slate-700 truncate font-mono mt-0.5">
                  {employee.labourCardId || "—"}
                </p>
                <div className="mt-1">{getExpiryBadge(employee.labourCardExpiryDate)}</div>
              </div>
            </div>

            {/* 5. Medical Insurance */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <HeartPulse className="h-5 w-5 text-slate-400 shrink-0" />
              <div className="overflow-hidden min-w-0">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                  Insurance Card
                </span>
                <p className="text-xs font-bold text-slate-700 truncate font-mono mt-0.5">
                  {employee.insuranceDetails || "—"}
                </p>
                <div className="mt-1">{getExpiryBadge(employee.insuranceExpiryDate)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Document Lockers Section (Above Leave Balances) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xl shadow-slate-200/30">
          <div className="mb-4">
            <h3 className="text-sm font-black uppercase tracking-wider text-[#102A2D]">
              Document Lockers
            </h3>
            <p className="text-xs text-slate-400 font-medium">
              Uploaded Employee Verification Documents
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Employee Photo */}
            <div className="border border-slate-100 rounded-2xl p-5 flex flex-col justify-between items-center text-center bg-slate-50/70 hover:bg-slate-50 transition-colors">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Employee Photo</span>
              {employee.photoFileId ? (
                <div className="flex flex-col items-center gap-2">
                  <Avatar className="h-16 w-16 border-2 border-white shadow-md">
                    <AvatarImage src={`/api/files/${employee.photoFileId.replace(/^\/api\/files\//, "")}`} />
                    <AvatarFallback>EMP</AvatarFallback>
                  </Avatar>
                  <a
                    href={`/api/files/${employee.photoFileId.replace(/^\/api\/files\//, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 mt-1"
                  >
                    <Download className="h-3.5 w-3.5" /> View Photo
                  </a>
                </div>
              ) : (
                <span className="text-xs text-slate-400 py-6 font-medium">No photo uploaded</span>
              )}
            </div>

            {/* 2. Emirates ID Copy */}
            <div className="border border-slate-100 rounded-2xl p-5 flex flex-col justify-between items-center text-center bg-slate-50/70 hover:bg-slate-50 transition-colors">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Emirates ID Copy</span>
              {employee.eidFileId ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="h-14 w-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shadow-sm">
                    <FileText className="h-7 w-7" />
                  </div>
                  <a
                    href={`/api/files/${employee.eidFileId.replace(/^\/api\/files\//, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 hover:underline flex items-center gap-1 mt-1"
                  >
                    <Download className="h-3.5 w-3.5" /> View EID Copy
                  </a>
                </div>
              ) : (
                <span className="text-xs text-slate-400 py-6 font-medium">No EID doc uploaded</span>
              )}
            </div>

            {/* 3. Contract File */}
            <div className="border border-slate-100 rounded-2xl p-5 flex flex-col justify-between items-center text-center bg-slate-50/70 hover:bg-slate-50 transition-colors">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Contract File</span>
              {employee.contractFileId ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shadow-sm">
                    <FileText className="h-7 w-7" />
                  </div>
                  <a
                    href={`/api/files/${employee.contractFileId.replace(/^\/api\/files\//, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-amber-600 hover:text-amber-700 hover:underline flex items-center gap-1 mt-1"
                  >
                    <Download className="h-3.5 w-3.5" /> View Contract File
                  </a>
                </div>
              ) : (
                <span className="text-xs text-slate-400 py-6 font-medium">No contract file uploaded</span>
              )}
            </div>

            {/* 4. Insurance Card */}
            <div className="border border-slate-100 rounded-2xl p-5 flex flex-col justify-between items-center text-center bg-slate-50/70 hover:bg-slate-50 transition-colors">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Insurance Card</span>
              {employee.insuranceFileId ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm">
                    <FileText className="h-7 w-7" />
                  </div>
                  <a
                    href={`/api/files/${employee.insuranceFileId.replace(/^\/api\/files\//, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 hover:underline flex items-center gap-1 mt-1"
                  >
                    <Download className="h-3.5 w-3.5" /> View Insurance Card
                  </a>
                </div>
              ) : (
                <span className="text-xs text-slate-400 py-6 font-medium">No insurance card uploaded</span>
              )}
            </div>
          </div>
        </div>

        {/* Leave Balances Grid (Carried Over + 30 Days + Net Available + Warning Leave) */}
        <div>
          <h3 className="text-sm font-black uppercase tracking-wider text-slate-500 mb-3 px-1">
            Official Leave Balances
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Net Available Annual Leave */}
            <div className="bg-gradient-to-br from-[#102A2D] to-[#17686F] text-white p-6 rounded-3xl shadow-lg relative overflow-hidden">
              <div className="relative z-10">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 block">
                    Net Available Leave
                  </span>
                  {balances.isProbationLocked && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30">
                      Probation ({balances.completedMonths || 0}/6 Mo)
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-4xl font-black font-mono tracking-tight text-white">
                    {balances.isProbationLocked 
                      ? (balances.accruedTotalToDate ?? 0) 
                      : (balances.remainingAnnual ?? balances.baseAnnual ?? 30)}
                  </span>
                  <span className="text-sm font-bold text-emerald-200">
                    Days {balances.isProbationLocked ? "(Accrued)" : ""}
                  </span>
                </div>
                <p className="text-[11px] text-slate-200/80 mt-2 font-medium">
                  {balances.isProbationLocked
                    ? `Accruing 2.5 days/mo • Locked until 6 months completed (${balances.monthsUntilProbationUnlock || 0} mo left)`
                    : `Includes ${balances.carriedOver || 0} carried over + ${balances.baseAnnual || 0} accrued current year (2.5/mo)`}
                </p>
              </div>
            </div>

            {/* Carried Over Balance */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-md">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                Carried-Over Balance
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black font-mono text-[#102A2D]">
                  {balances.carriedOver || 0}
                </span>
                <span className="text-xs font-bold text-slate-500">Days</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                From Year -1 (Max 30 days rollover)
              </p>
            </div>

            {/* Current Year Entitlement */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-md">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                Annual Entitlement
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black font-mono text-[#102A2D]">
                  30
                </span>
                <span className="text-xs font-bold text-slate-500">Days / Year</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Accruing 2.5 days per month (Max 60 cap)
              </p>
            </div>

            {/* Sick Leave Balance */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-md">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                Sick Leave Remaining
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black font-mono text-emerald-700">
                  {balances.remainingSick}
                </span>
                <span className="text-xs font-bold text-slate-500">/ 15 Days</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                Medical certificate required
              </p>
            </div>

            {/* Warning / Disciplinary Leave Box */}
            <div className="bg-white p-6 rounded-3xl border border-rose-200 shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 block">
                  Warning Leave
                </span>
                {balances.warningLeaveDays > 0 && (
                  <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-rose-100 text-rose-700">
                    Disciplinary
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-3xl font-black font-mono text-rose-600">
                  {balances.warningLeaveDays || 0}
                </span>
                <span className="text-xs font-bold text-slate-500">Days</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2">
                HR-imposed unpaid disciplinary action
              </p>
            </div>
          </div>
        </div>

        {/* Leave Requests & Disciplinary History Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/30 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-[#102A2D]">
                Leave & Permissions History
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                All submitted applications, approvals, and administrative actions
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="py-3 px-6">Reference</th>
                  <th className="py-3 px-6">Type & Origin</th>
                  <th className="py-3 px-6">Dates</th>
                  <th className="py-3 px-6 text-center">Duration</th>
                  <th className="py-3 px-6">Reason / Notice</th>
                  <th className="py-3 px-6 text-center">Status</th>
                  <th className="py-3 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {leaveRequests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 font-bold">
                      No leave requests or administrative actions recorded.
                    </td>
                  </tr>
                ) : (
                  leaveRequests.map((l: any) => {
                    const isMandatory = l.isMandatory || l.origin === "HR_MANDATORY"

                    return (
                      <tr
                        key={l.id}
                        className={`hover:bg-slate-50/50 transition-colors ${
                          isMandatory ? "bg-amber-50/30" : ""
                        }`}
                      >
                        {/* Reference */}
                        <td className="py-4 px-6 font-mono font-bold text-slate-600">
                          {l.referenceNumber || "—"}
                        </td>

                        {/* Type & Warning Badge */}
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#102A2D]">{l.type}</span>
                            {isMandatory && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black bg-rose-50 text-rose-600 border border-rose-200 uppercase tracking-wider">
                                <AlertTriangle className="h-3 w-3" /> HR Forced
                              </span>
                            )}
                          </div>
                          {l.isUnpaid && (
                            <span className="text-[10px] text-amber-700 font-bold block mt-0.5">
                              Unpaid Leave
                            </span>
                          )}
                        </td>

                        {/* Dates */}
                        <td className="py-4 px-6 text-slate-600">
                          {new Date(l.startDate).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}{" "}
                          →{" "}
                          {new Date(l.endDate).toLocaleDateString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>

                        {/* Duration */}
                        <td className="py-4 px-6 text-center font-mono font-bold text-[#17686F]">
                          {l.days} Day{l.days > 1 ? "s" : ""}
                        </td>

                        {/* Reason / Warning Notice */}
                        <td className="py-4 px-6 max-w-xs">
                          {isMandatory ? (
                            <div className="p-2 rounded-xl bg-amber-100/50 border border-amber-200/80 text-[11px] text-amber-900">
                              <p className="font-bold flex items-center gap-1">
                                <AlertTriangle className="h-3 w-3 text-amber-600 shrink-0" />
                                Disciplinary Notice:
                              </p>
                              <p className="mt-0.5">{l.warningNotice || l.reason}</p>
                            </div>
                          ) : (
                            <p className="text-slate-600 truncate" title={l.reason}>
                              {l.reason || "—"}
                            </p>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-4 px-6 text-center">
                          {l.status === "APPROVED" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <CheckCircle2 className="h-3 w-3" /> Approved
                            </span>
                          )}
                          {l.status === "PENDING" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200">
                              <Clock className="h-3 w-3" /> Pending HR
                            </span>
                          )}
                          {l.status === "REJECTED" && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                              <XCircle className="h-3 w-3" /> Rejected
                            </span>
                          )}
                        </td>

                        {/* Action */}
                        <td className="py-4 px-6 text-right">
                          {isMandatory ? (
                            <span
                              className="text-[10px] font-black uppercase tracking-wider text-slate-400 cursor-not-allowed"
                              title="Mandatory HR action cannot be cancelled or edited"
                            >
                              Locked by HR
                            </span>
                          ) : l.status === "PENDING" ? (
                            <Button
                              onClick={() => handleCancel(l.id)}
                              disabled={cancellingId === l.id}
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2.5 rounded-lg text-rose-600 hover:text-rose-700 hover:bg-rose-50 text-xs font-bold"
                            >
                              {cancellingId === l.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                "Cancel"
                              )}
                            </Button>
                          ) : (
                            <span className="text-slate-300 font-bold">—</span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  )
}
