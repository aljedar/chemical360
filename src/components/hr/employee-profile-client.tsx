"use client"

import React, { useState } from "react"
import { format } from "date-fns"
import { ArrowLeft, Edit2, ShieldAlert, Building, Save, Briefcase, Download, Trash2, Plus, PenTool, Upload, Check, X, FileText, Clock, AlertTriangle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { PageHeader } from "@/components/layout/page-header"
import Link from "next/link"
import { updateEmployeeBanking, addEmployeeAsset, removeEmployeeAsset, updateEmployeeAllowances, submitLeaveRequest, updateEmployee, uploadEmployeePhoto, approveLeaveRequest, rejectLeaveRequest, updateEmployeeOperationalMatrix, encashPaidLeavesDue, processAnnualLeaveRollover, deleteLeaveRequest, imposeMandatoryLeave, uploadEmployeeDocument, terminateEmployeeContract, reactivateEmployeeContract } from "@/app/actions/hr"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { SignaturePad } from "@/components/ui/signature-pad"
import { SignatureSelector } from "@/components/signatures/signature-selector"
import { Switch } from "@/components/ui/switch"
import { calculateEmployeeLeaveAccrual } from "@/lib/leave-calculator"

export function EmployeeProfileClient({ employee }: { employee: any }) {
  const [bankingForm, setBankingForm] = useState({
    bankName: employee.bankName || "",
    bankAccountNumber: employee.bankAccountNumber || "",
    bankIban: employee.bankIban || ""
  })
  
  const [contractForm, setContractForm] = useState({
    contractNumber: employee.contractNumber || ""
  })
  
  const [assetForm, setAssetForm] = useState({
    category: "Laptop",
    details: "",
    assignedDate: new Date().toISOString().split('T')[0]
  })
  
  const [allowanceForm, setAllowanceForm] = useState({
    type: "Housing Allowance",
    amount: 0
  })

  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false)
  const [directApproval, setDirectApproval] = useState(false)
  const [directManagerName, setDirectManagerName] = useState("")
  const [directManagerSignature, setDirectManagerSignature] = useState<string | null>(null)

  const [leaveForm, setLeaveForm] = useState({
    type: "Annual Leave",
    startDate: "",
    endDate: "",
    reason: "",
    signature: null as string | null
  })

  // Formal Warning State
  const [isMandatoryDialogOpen, setIsMandatoryDialogOpen] = useState(false)
  const [mandatoryForm, setMandatoryForm] = useState({
    startDate: "",
    endDate: "",
    violationCategory: "Health & Safety Violation",
    reason: "",
    disciplinaryAction: "Written Warning",
    warningNotice: "",
    employeeSignature: "" as string | null,
  })
  const [mandatoryManagerName, setMandatoryManagerName] = useState("Raphael Constantine")
  const [mandatoryManagerSignature, setMandatoryManagerSignature] = useState<string | null>("/signatures/Raphael_Constantine.png")
  const [isImposing, setIsImposing] = useState(false)

  const handleWarningEmployeeSigUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) {
      setMandatoryForm((p) => ({ ...p, employeeSignature: null }))
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setMandatoryForm((p) => ({ ...p, employeeSignature: String(reader.result || "") }))
    }
    reader.readAsDataURL(file)
  }

  const handleImposeMandatory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mandatoryForm.startDate || !mandatoryForm.endDate) return toast.error("Date of incident and date of issue are required")
    if (!mandatoryForm.reason.trim()) return toast.error("Description of violation is required")
    if (!mandatoryForm.warningNotice.trim()) return toast.error("Description of disciplinary action is required")

    setIsImposing(true)
    try {
      const res = await imposeMandatoryLeave(employee.id, {
        startDate: mandatoryForm.startDate,
        endDate: mandatoryForm.endDate,
        days: 1,
        violationCategory: mandatoryForm.violationCategory,
        reason: mandatoryForm.reason.trim(),
        disciplinaryAction: mandatoryForm.disciplinaryAction,
        warningNotice: mandatoryForm.warningNotice.trim(),
        employeeSignature: mandatoryForm.employeeSignature || null,
        managerName: mandatoryManagerName,
        managerSignature: mandatoryManagerSignature || "/signatures/Raphael_Constantine.png"
      })
      if (res.success) {
        toast.success("Formal warning issued successfully")
        setIsMandatoryDialogOpen(false)
        setMandatoryForm({
          startDate: "",
          endDate: "",
          violationCategory: "Health & Safety Violation",
          reason: "",
          disciplinaryAction: "Written Warning",
          warningNotice: "",
          employeeSignature: null,
        })
        setMandatoryManagerName("Raphael Constantine")
        setMandatoryManagerSignature("/signatures/Raphael_Constantine.png")
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to issue warning")
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred")
    } finally {
      setIsImposing(false)
    }
  }

  // Direct Document Upload State & Handler
  const [uploadingDoc, setUploadingDoc] = useState<string | null>(null)

  const handleDirectDocUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "insurance" | "eid" | "contract") => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingDoc(type)
    const formData = new FormData()
    formData.append("file", file)
    try {
      const res = await uploadEmployeeDocument(employee.id, type, formData)
      if (res.success) {
        toast.success(`${type.toUpperCase()} document uploaded successfully!`)
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to upload document")
      }
    } catch (err: any) {
      toast.error(err.message || "An error occurred during upload")
    } finally {
      setUploadingDoc(null)
    }
  }

  // Action states
  const [isUpdatingBank, setIsUpdatingBank] = useState(false)
  const [isUpdatingContract, setIsUpdatingContract] = useState(false)
  
  // Signature Dialog State
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false)
  const [leaveToApprove, setLeaveToApprove] = useState<string | null>(null)
  const [managementActionType, setManagementActionType] = useState<"APPROVE" | "REJECT">("APPROVE")
  const [managerSignatureImage, setManagerSignatureImage] = useState<string | null>(null)
  const [authorizedManagerId, setAuthorizedManagerId] = useState<string>("")
  const [isApproving, setIsApproving] = useState(false)

  // Dynamic UAE Labor Law Article 29 compliant accrual, 6-month probation lock & 2-year sunset
  const accrual = calculateEmployeeLeaveAccrual(employee)

  // Calculate leave balances (Sick Leave resets yearly from joiningDate anniversary, 45 days MOHRE)
  const nowRef = new Date()
  const empJoin = employee.joiningDate ? new Date(employee.joiningDate) : new Date(nowRef.getFullYear(), 0, 1)
  let sickYearStart = new Date(nowRef.getFullYear(), empJoin.getMonth(), empJoin.getDate())
  if (sickYearStart > nowRef) {
    sickYearStart = new Date(nowRef.getFullYear() - 1, empJoin.getMonth(), empJoin.getDate())
  }
  const sickEntitlement = Math.max(45, employee.maxSickLeave || 45)

  const approvedAnnual = employee.leaveRequests?.filter((r: any) => r.type === "Annual Leave" && r.status === "APPROVED").reduce((sum: number, r: any) => sum + (Number(r.days) || 0), 0) || 0
  const approvedSick = employee.leaveRequests?.filter((r: any) => r.type === "Sick Leave" && r.status === "APPROVED" && new Date(r.startDate) >= sickYearStart).reduce((sum: number, r: any) => sum + (Number(r.days) || 0), 0) || 0
  const approvedMaternity = employee.leaveRequests?.filter((r: any) => r.type === "Maternity Leave" && r.status === "APPROVED").reduce((sum: number, r: any) => sum + (Number(r.days) || 0), 0) || 0
  const approvedUnpaid = employee.leaveRequests?.filter((r: any) => (r.type === "Unpaid Leave" || r.isUnpaid) && r.type !== "Warning" && r.status === "APPROVED").reduce((sum: number, r: any) => sum + (Number(r.days) || 0), 0) || 0

  const balanceAnnual = accrual.netAvailable
  const balanceSick = Math.max(0, sickEntitlement - approvedSick)
  const balanceMaternity = Math.max(0, employee.maxMaternityLeave - approvedMaternity)

  const warningLeaves = employee.leaveRequests?.filter((r: any) => (r.isMandatory || r.origin === "HR_MANDATORY" || r.type === "Warning") && r.status === "APPROVED") || []
  const warningLeaveDays = warningLeaves.length

  // Probation check (6-month rule)
  const isUnderProbation = accrual.isProbationLocked
  
  // Handlers
  const handleUpdateBanking = async () => {
    setIsUpdatingBank(true)
    const res = await updateEmployeeBanking(employee.id, bankingForm)
    if (res.success) toast.success("Bank details updated")
    else toast.error("Failed to update bank details")
    setIsUpdatingBank(false)
  }

  const handleUpdateContract = async () => {
    setIsUpdatingContract(true)
    const res = await updateEmployee(employee.id, {
      ...employee,
      contractNumber: contractForm.contractNumber
    })
    if (res.success) toast.success("Contract details updated")
    else toast.error("Failed to update contract details")
    setIsUpdatingContract(false)
  }

  const handleAddAsset = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assetForm.details) return toast.error("Asset details required")
    const res = await addEmployeeAsset(employee.id, assetForm)
    if (res.success) {
      toast.success("Asset assigned")
      setAssetForm({ category: "Laptop", details: "", assignedDate: new Date().toISOString().split('T')[0] })
    } else toast.error("Failed to assign asset")
  }

  const handleRemoveAsset = async (assetId: string) => {
    if (!confirm("Remove this asset?")) return
    const res = await removeEmployeeAsset(assetId, employee.id)
    if (res.success) toast.success("Asset removed")
    else toast.error("Failed to remove asset")
  }

  const handleAddAllowance = async (e: React.FormEvent) => {
    e.preventDefault()
    if (allowanceForm.amount <= 0) return toast.error("Amount must be greater than 0")
    
    // Add to existing allowances and save
    const updatedAllowances = [...employee.allowances, allowanceForm]
    const res = await updateEmployeeAllowances(employee.id, updatedAllowances)
    if (res.success) {
      toast.success("Allowance added")
      setAllowanceForm({ type: "Housing Allowance", amount: 0 })
    } else toast.error("Failed to add allowance")
  }
  
  const handleRemoveAllowance = async (index: number) => {
    const updatedAllowances = employee.allowances.filter((_: any, i: number) => i !== index)
    const res = await updateEmployeeAllowances(employee.id, updatedAllowances)
    if (res.success) toast.success("Allowance removed")
    else toast.error("Failed to remove allowance")
  }

  const handleRequestLeave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!leaveForm.signature) return toast.error("Employee signature required")
    if (directApproval && (!directManagerSignature || !directManagerName)) {
      return toast.error("Manager name and signature are required for direct approval")
    }
    
    const sDate = new Date(leaveForm.startDate)
    const eDate = new Date(leaveForm.endDate)
    const days = Math.ceil(Math.abs(eDate.getTime() - sDate.getTime()) / (1000 * 60 * 60 * 24)) + 1
    
    if (days <= 0 || isNaN(days)) return toast.error("Invalid dates")

    const res = await submitLeaveRequest({
      employeeId: employee.id,
      type: leaveForm.type,
      startDate: leaveForm.startDate,
      endDate: leaveForm.endDate,
      days,
      reason: leaveForm.reason,
      signature: leaveForm.signature,
      managerSignature: directApproval ? directManagerSignature : null,
      managerName: directApproval ? directManagerName : null
    })

    if (res.success) {
      toast.success(directApproval ? "Leave authorized & approved directly" : "Leave requested successfully")
      setIsLeaveDialogOpen(false)
      setLeaveForm({
        type: "Annual Leave",
        startDate: "",
        endDate: "",
        reason: "",
        signature: null
      })
      setDirectApproval(false)
      setDirectManagerSignature(null)
      setDirectManagerName("")
    } else {
      toast.error(res.message || "Failed to request leave")
    }
  }

  const openManagementDialog = (id: string, action: "APPROVE" | "REJECT") => {
    setLeaveToApprove(id)
    setManagementActionType(action)
    setManagerSignatureImage(null)
    setAuthorizedManagerId("")
    setIsApproveDialogOpen(true)
  }

  const handleManagementDecision = async () => {
    if (!leaveToApprove || !managerSignatureImage) {
      return toast.error("Manager digital signature is required")
    }
    setIsApproving(true)
    if (managementActionType === "APPROVE") {
      const res = await approveLeaveRequest(leaveToApprove, managerSignatureImage, authorizedManagerId)
      if (res.success) {
        toast.success("Leave approved and digitally signed")
        setIsApproveDialogOpen(false)
      } else {
        toast.error(res.message || "Failed to approve")
      }
    } else {
      const res = await rejectLeaveRequest(leaveToApprove, managerSignatureImage, authorizedManagerId)
      if (res.success) {
        toast.success("Leave rejected and digitally endorsed")
        setIsApproveDialogOpen(false)
      } else {
        toast.error(res.message || "Failed to reject")
      }
    }
    setIsApproving(false)
  }

  const handleDeleteLeave = async (id: string) => {
    if (!confirm("Are you sure you want to delete/revoke this leave request? This will restore any deducted leave balances.")) return
    const res = await deleteLeaveRequest(id)
    if (res.success) toast.success("Leave request deleted")
    else toast.error(res.message || "Failed to delete leave request")
  }

  const handleEncash = async () => {
    const input = prompt(`Enter number of days to encash from accumulated balance (${employee.paidLeavesDue || 0} Days available):`)
    if (!input) return
    const days = parseFloat(input)
    if (isNaN(days) || days <= 0) return toast.error("Invalid number of days")
    const res = await encashPaidLeavesDue(employee.id, days)
    if (res.success) toast.success(`Successfully encashed ${days} days`)
    else toast.error(res.message || "Failed to encash leaves")
  }

  const handleRollover = async () => {
    if (!confirm("Process Anniversary Rollover? Unused annual leave days will be transferred to Paid Leaves Due.")) return
    const res = await processAnnualLeaveRollover(employee.id)
    if (res.success) toast.success(`Anniversary rollover completed! Rolled over ${res.rolledOverDays} days.`)
    else toast.error(res.message || "Failed to process rollover")
  }

  const handleDownloadLeaveForm = (id: string) => {
    window.open(`/api/hr/leave/${id}/pdf`, '_blank')
  }

  const handleDownloadWarningLetter = (id: string) => {
    window.open(`/api/hr/leave/${id}/warning-pdf`, '_blank')
  }

  const [isTerminateDialogOpen, setIsTerminateDialogOpen] = useState(false)
  const [terminateReason, setTerminateReason] = useState("")
  const [isTerminating, setIsTerminating] = useState(false)

  const handleTerminateContract = async () => {
    setIsTerminating(true)
    try {
      const res = await terminateEmployeeContract(employee.id, terminateReason)
      if (res.success) {
        toast.success("Contract terminated — employee status set to Deactivated")
        setIsTerminateDialogOpen(false)
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to terminate contract")
      }
    } finally {
      setIsTerminating(false)
    }
  }

  const handleReactivateContract = async () => {
    const res = await reactivateEmployeeContract(employee.id)
    if (res.success) {
      toast.success("Employee reactivated")
      window.location.reload()
    } else {
      toast.error(res.message || "Failed to reactivate")
    }
  }

  const totalSalary = employee.salary + employee.allowances.reduce((acc: number, curr: any) => acc + curr.amount, 0)

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline={`Employee ID: ${employee.internalId || employee.employeeCode}`}
        title={`${employee.name} ${employee.lastName || ""}`}
        description={`${employee.designation || "Employee"} | ${employee.department} | ${employee.location}`}
        icon={Briefcase}
      >
        <div className="flex items-center gap-3">
          {employee.status === "DEACTIVATED" ? (
            <>
              <Badge variant="outline" className="h-9 px-3 bg-rose-50 text-rose-700 border-rose-300 font-black uppercase text-[11px] tracking-wider">
                Deactivated
              </Badge>
              <Button variant="outline" onClick={handleReactivateContract} className="h-12 border-emerald-300 text-emerald-700 rounded-xl hover:bg-emerald-50 font-bold uppercase tracking-widest text-[11px] px-5">
                Reactivate
              </Button>
            </>
          ) : (
            <Dialog open={isTerminateDialogOpen} onOpenChange={setIsTerminateDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="h-12 border-rose-300 bg-rose-50/60 text-rose-700 rounded-xl hover:bg-rose-100 font-black uppercase tracking-widest text-[11px] px-5">
                  Terminate Contract
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md bg-white rounded-3xl p-6 border border-slate-200 shadow-2xl">
                <DialogHeader>
                  <DialogTitle className="text-lg font-black text-rose-700">Terminate Contract</DialogTitle>
                  <DialogDescription className="text-xs text-slate-500">
                    This will set {employee.name}&apos;s directory status to <strong>Deactivated</strong> and hide them from the default Active HR directory.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-2 py-2">
                  <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Termination Reason / Note</Label>
                  <Textarea
                    rows={3}
                    placeholder="Enter termination reason or end-of-service note..."
                    value={terminateReason}
                    onChange={(e) => setTerminateReason(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setIsTerminateDialogOpen(false)}>Cancel</Button>
                  <Button type="button" variant="destructive" onClick={handleTerminateContract} disabled={isTerminating}>
                    {isTerminating ? "Deactivating..." : "Confirm Terminate"}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          )}
          <Link href="/dashboard/hr">
            <Button variant="outline" className="h-12 border-slate-200 text-slate-500 rounded-xl hover:bg-slate-50 font-bold uppercase tracking-widest text-[11px] px-6 gap-2">
              <ArrowLeft className="h-4 w-4" /> Back to Directory
            </Button>
          </Link>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Quick Profile & Banking */}
        <div className="space-y-6">
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardContent className="p-8 flex flex-col items-center text-center">
              <div className="relative group cursor-pointer" onClick={() => document.getElementById('photo-upload')?.click()}>
                <Avatar className="h-32 w-32 border-4 border-white shadow-lg mb-4 relative overflow-hidden transition-all duration-300">
                  <AvatarImage src={employee.photoFileId ? `/api/files/${employee.photoFileId}` : ""} className="object-cover" />
                  <AvatarFallback className="text-2xl bg-indigo-50 text-indigo-700 font-bold tracking-widest uppercase">
                    {employee.name.substring(0,2)}
                  </AvatarFallback>
                </Avatar>
                <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white text-[10px] font-bold uppercase tracking-widest mb-4">
                  <Upload className="h-6 w-6 mb-1" />
                  Upload
                </div>
                <input 
                  type="file" 
                  id="photo-upload" 
                  className="hidden" 
                  accept="image/*"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const formData = new FormData()
                    formData.append("file", file)
                    const res = await uploadEmployeePhoto(employee.id, formData)
                    if (res.success) {
                      toast.success("Photo updated successfully!")
                    } else {
                      toast.error("Failed to upload photo")
                    }
                  }}
                />
              </div>
              <h2 className="text-xl font-black text-slate-900">{employee.name} {employee.lastName || ""}</h2>
              <p className="text-slate-600 font-bold text-xs mt-1">{employee.designation || "Employee"}</p>
              <p className="text-slate-400 font-medium text-xs">{employee.company}</p>
              <Badge variant="outline" className="mt-3 bg-emerald-50 text-emerald-700 border-emerald-200">ACTIVE</Badge>
              
              <div className="w-full mt-6 space-y-3 text-left">
                <div className="flex justify-between border-b pb-2">
                  <span className="text-xs text-slate-400 font-bold">Email</span>
                  <span className="text-xs text-slate-700 font-medium">{employee.personalEmail}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-xs text-slate-400 font-bold">Phone</span>
                  <span className="text-xs text-slate-700 font-medium">{employee.personalPhone}</span>
                </div>
                <div className="flex justify-between border-b pb-2 gap-4">
                  <span className="text-xs text-slate-400 font-bold shrink-0">Address</span>
                  <span className="text-xs text-slate-700 font-medium text-right leading-relaxed break-words">{employee.address || "—"}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-xs text-slate-400 font-bold">Emirates ID</span>
                  <span className="text-xs text-slate-700 font-mono font-medium">{employee.eid}</span>
                </div>
                <div className="flex justify-between border-b pb-2">
                  <span className="text-xs text-slate-400 font-bold">Joining Date</span>
                  <span className="text-xs text-slate-700 font-medium">{employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
                </div>
                <div className="flex justify-between pb-2">
                  <span className="text-xs text-slate-400 font-bold">Birthday</span>
                  <span className="text-xs text-slate-700 font-medium">{employee.birthDate ? new Date(employee.birthDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-[#17686F]">Corporate & Banking</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>JSF Contract Number</Label>
                <div className="flex gap-2">
                  <Input value={contractForm.contractNumber} onChange={e => setContractForm(p => ({ ...p, contractNumber: e.target.value }))} placeholder="JSF-CONT-001" />
                  <Button onClick={handleUpdateContract} disabled={isUpdatingContract} size="icon" className="shrink-0 bg-[#17686F] hover:bg-[#125358]">
                    <Save className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2 pt-4">
                <Label>Bank Name</Label>
                <Input value={bankingForm.bankName} onChange={e => setBankingForm(p => ({ ...p, bankName: e.target.value }))} placeholder="Emirates NBD" />
              </div>
              <div className="space-y-2">
                <Label>Account Number</Label>
                <Input value={bankingForm.bankAccountNumber} onChange={e => setBankingForm(p => ({ ...p, bankAccountNumber: e.target.value }))} placeholder="1010101010" />
              </div>
              <div className="space-y-2">
                <Label>IBAN Number</Label>
                <Input value={bankingForm.bankIban} onChange={e => setBankingForm(p => ({ ...p, bankIban: e.target.value }))} placeholder="AE00000000000000" />
              </div>
              <Button onClick={handleUpdateBanking} disabled={isUpdatingBank} className="w-full bg-[#17686F] hover:bg-[#125358] uppercase text-xs tracking-widest font-black h-12 rounded-xl">
                Update Bank Details
              </Button>
            </CardContent>
          </Card>

          {/* Compliance & Verification Expiry Card */}
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-[#17686F]">Compliance & Verification Dates</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {/* 1. Emirates ID */}
              <div className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="text-xs font-bold text-slate-700">1. Emirates ID</p>
                  <p className="text-[10px] text-slate-400 font-mono">{employee.eid || "No EID"}</p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700">
                  {employee.eidExpiryDate ? new Date(employee.eidExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </span>
              </div>

              {/* 2. Passport */}
              <div className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="text-xs font-bold text-slate-700">2. Passport</p>
                  <p className="text-[10px] text-slate-400 font-mono">{employee.passportId || "No Passport ID"}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-slate-700 block">
                    Exp: {employee.passportExpiryDate ? new Date(employee.passportExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </span>
                  {employee.passportIssueDate && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      Issue: {new Date(employee.passportIssueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
              </div>

              {/* 3. Resident Visa */}
              <div className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="text-xs font-bold text-slate-700">3. Resident Visa</p>
                  <p className="text-[10px] text-slate-400 font-mono">{employee.visaNumber || "No Visa Number"}</p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700">
                  {employee.visaExpiryDate ? new Date(employee.visaExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </span>
              </div>

              {/* 4. Labour Card & Contract */}
              <div className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="text-xs font-bold text-slate-700">4. Labour Card & Contract</p>
                  <p className="text-[10px] text-slate-400 font-mono">{employee.labourCardId ? `Card: ${employee.labourCardId}` : (employee.contractNumber || "No Labour Ref")}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono font-bold text-slate-700 block">
                    Card: {employee.labourCardExpiryDate ? new Date(employee.labourCardExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </span>
                  {employee.contractExpiryDate && (
                    <span className="text-[10px] text-slate-400 font-mono">
                      Cont: {new Date(employee.contractExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </div>
              </div>

              {/* 5. Medical Insurance */}
              <div className="flex justify-between items-center pb-1">
                <div>
                  <p className="text-xs font-bold text-slate-700">5. Medical Insurance</p>
                  <p className="text-[10px] text-slate-400 font-mono">{employee.insuranceDetails || "No Insurance Details"}</p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700">
                  {employee.insuranceExpiryDate ? new Date(employee.insuranceExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Health Insurance Card */}
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-[#17686F]">Health Insurance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="text-xs font-bold text-slate-700">Provider & Details</p>
                  <p className="text-[10px] text-slate-400 font-mono">{employee.insuranceDetails || "No Provider Added"}</p>
                </div>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <div>
                  <p className="text-xs font-bold text-slate-700">Monthly Premium</p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700">
                  AED {employee.insuranceCost?.toLocaleString() || "0.00"}
                </span>
              </div>
              <div className="flex justify-between items-center pb-1">
                <div>
                  <p className="text-xs font-bold text-slate-700">Expiry Date</p>
                </div>
                <span className="text-xs font-mono font-bold text-slate-700">
                  {employee.insuranceExpiryDate ? new Date(employee.insuranceExpiryDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Middle Column: Salary & Assets */}
        <div className="space-y-6 lg:col-span-2">
          
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <div>
                <CardTitle className="text-sm font-black uppercase tracking-widest text-[#17686F]">Salary Breakdown (UAE Law)</CardTitle>
                <CardDescription>Basic Salary & Allowances</CardDescription>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Total Salary</p>
                <p className="text-2xl font-black text-slate-900">AED {totalSalary.toLocaleString()}</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 mb-6">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-700">Basic Salary</span>
                  <span className="font-black text-slate-900">AED {employee.salary.toLocaleString()}</span>
                </div>
              </div>

              <form onSubmit={handleAddAllowance} className="flex gap-4 items-end mb-6">
                <div className="flex-1 space-y-2">
                  <Label>Allowance Type</Label>
                  <Select value={allowanceForm.type} onValueChange={(val) => setAllowanceForm(p => ({...p, type: val}))}>
                    <SelectTrigger><SelectValue/></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Housing Allowance">Housing Allowance</SelectItem>
                      <SelectItem value="Transport Allowance">Transport Allowance</SelectItem>
                      <SelectItem value="Food Allowance">Food Allowance</SelectItem>
                      <SelectItem value="Communication Allowance">Communication Allowance</SelectItem>
                      <SelectItem value="Other Allowance">Other Allowance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Amount (AED)</Label>
                  <Input type="number" required min="0" value={allowanceForm.amount || ""} onChange={e => setAllowanceForm(p => ({...p, amount: parseFloat(e.target.value)}))} />
                </div>
                <Button type="submit" className="bg-[#17686F] hover:bg-[#125358] h-10 w-10 shrink-0 p-0 rounded-xl">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>

              <div className="space-y-2">
                {employee.allowances.map((al: any, idx: number) => (
                  <div key={al.id} className="flex justify-between items-center p-3 border rounded-xl bg-white shadow-sm group">
                    <span className="text-sm font-semibold text-slate-700">{al.type}</span>
                    <div className="flex items-center gap-4">
                      <span className="font-black text-slate-900">AED {al.amount.toLocaleString()}</span>
                      <Button variant="ghost" size="icon" onClick={() => handleRemoveAllowance(idx)} className="h-8 w-8 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-[#17686F]">Asset Registration</CardTitle>
              <CardDescription>Track company equipment assigned to personnel</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddAsset} className="flex gap-4 items-end mb-6">
                <div className="flex-1 space-y-2">
                  <Label>Asset Category</Label>
                  <Select value={assetForm.category} onValueChange={(val) => setAssetForm(p => ({...p, category: val}))}>
                    <SelectTrigger><SelectValue/></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Laptop">Laptop / PC</SelectItem>
                      <SelectItem value="Phone">Phone / SIM</SelectItem>
                      <SelectItem value="Car">Company Car</SelectItem>
                      <SelectItem value="Safety">Safety Equipment</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 space-y-2">
                  <Label>Details (Make/Model/Serial)</Label>
                  <Input required value={assetForm.details} onChange={e => setAssetForm(p => ({...p, details: e.target.value}))} />
                </div>
                <div className="w-40 space-y-2">
                  <Label>Assigned Date</Label>
                  <Input type="date" required value={assetForm.assignedDate} onChange={e => setAssetForm(p => ({...p, assignedDate: e.target.value}))} />
                </div>
                <Button type="submit" className="bg-[#17686F] hover:bg-[#125358] h-10 rounded-xl px-6 text-xs uppercase font-bold tracking-wider">
                  Assign
                </Button>
              </form>

              <div className="border rounded-2xl overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-widest">
                    <tr>
                      <th className="px-4 py-3 border-b">Category</th>
                      <th className="px-4 py-3 border-b">Details</th>
                      <th className="px-4 py-3 border-b">Assigned Date</th>
                      <th className="px-4 py-3 border-b">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {employee.assets.length === 0 ? (
                      <tr><td colSpan={4} className="text-center py-6 text-slate-400">No assets assigned</td></tr>
                    ) : employee.assets.map((ast: any) => (
                      <tr key={ast.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-semibold text-slate-700">{ast.category}</td>
                        <td className="px-4 py-3 text-slate-600">{ast.details}</td>
                        <td className="px-4 py-3 font-mono text-[10px]">{new Date(ast.assignedDate).toLocaleDateString()}</td>
                        <td className="px-4 py-3">
                          <Button variant="ghost" size="icon" onClick={() => handleRemoveAsset(ast.id)} className="h-7 w-7 text-red-500">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          <form action={async (formData) => {
            const data = {
              uaeDrivingLicense: formData.get("uaeDrivingLicense"),
              safetyShoesNo: formData.get("safetyShoesNo"),
              safetyUniformSize: formData.get("safetyUniformSize"),
              ppeHighVizVest: formData.get("ppeHighVizVest") === "true",
              idCardIssued: formData.get("idCardIssued") === "true",
              carPlate: formData.get("carPlate"),
              mulkiya: formData.get("mulkiya"),
              carInsurance: formData.get("carInsurance"),
              laptopId: formData.get("laptopId"),
              techEmail: formData.get("techEmail"),
              simCardNumber: formData.get("simCardNumber"),
              deploymentMonth: formData.get("deploymentMonth")
            };
            const res = await updateEmployeeOperationalMatrix(employee.id, data);
            if (res.success) toast.success("Operational matrix updated");
            else toast.error("Failed to update matrix");
          }}>
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0 bg-white mb-8">
            <CardHeader className="flex flex-row justify-between items-center">
              <div>
                <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-800">Operational Matrix Details</CardTitle>
                <CardDescription>Safety, Car, and Tech specifics</CardDescription>
              </div>
              <Button type="submit" className="bg-[#17686F] hover:bg-[#114b51] text-white rounded-xl">Save Matrix Details</Button>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Safety Details */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 border-b border-emerald-100 pb-2">Safety & Additional</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] text-slate-500">UAE Driving License</Label>
                      <Input name="uaeDrivingLicense" defaultValue={employee.uaeDrivingLicense || ""} placeholder="License No." className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">Safety Shoes No.</Label>
                      <Input name="safetyShoesNo" defaultValue={employee.safetyShoesNo || ""} placeholder="Size/No" className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">Uniform Size</Label>
                      <Input name="safetyUniformSize" defaultValue={employee.safetyUniformSize || ""} placeholder="S/M/L/XL" className="h-8 text-xs font-bold" />
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border">
                      <Label className="text-[10px] font-bold">PPE (High Viz Vest)</Label>
                      <select name="ppeHighVizVest" defaultValue={employee.ppeHighVizVest ? "true" : "false"} className="bg-transparent text-xs font-bold outline-none cursor-pointer">
                        <option value="true">ISSUED</option>
                        <option value="false">PENDING</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 p-2 rounded-lg border">
                      <Label className="text-[10px] font-bold">ID Card</Label>
                      <select name="idCardIssued" defaultValue={employee.idCardIssued ? "true" : "false"} className="bg-transparent text-xs font-bold outline-none cursor-pointer">
                        <option value="true">ISSUED</option>
                        <option value="false">PENDING</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Car Details */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 border-b border-indigo-100 pb-2">Car Details</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] text-slate-500">Car Plate No.</Label>
                      <Input name="carPlate" defaultValue={employee.carPlate || ""} placeholder="Plate Number" className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">Mulkiya No.</Label>
                      <Input name="mulkiya" defaultValue={employee.mulkiya || ""} placeholder="Registration No." className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">Car Insurance</Label>
                      <Input name="carInsurance" defaultValue={employee.carInsurance || ""} placeholder="Insurance Provider/No" className="h-8 text-xs font-bold" />
                    </div>
                  </div>
                </div>

                {/* Tech Details */}
                <div className="space-y-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-widest text-sky-600 border-b border-sky-100 pb-2">Tech Details</h4>
                  
                  <div className="space-y-3">
                    <div>
                      <Label className="text-[10px] text-slate-500">Laptop ID</Label>
                      <Input name="laptopId" defaultValue={employee.laptopId || ""} placeholder="Serial/ID" className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">Email Address</Label>
                      <Input name="techEmail" defaultValue={employee.techEmail || ""} placeholder="user@domain.com" className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">SIM Card Number</Label>
                      <Input name="simCardNumber" defaultValue={employee.simCardNumber || ""} placeholder="05x-xxxxxxx" className="h-8 text-xs font-bold" />
                    </div>
                    <div>
                      <Label className="text-[10px] text-slate-500">Deployment Month</Label>
                      <Input name="deploymentMonth" defaultValue={employee.deploymentMonth || ""} placeholder="e.g. Jan 2026" className="h-8 text-xs font-bold" />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
          </form>

          {/* Document Lockers Card */}
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0 bg-white mb-8">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-slate-800">Document Lockers</CardTitle>
              <CardDescription>Uploaded Employee Verification Documents</CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                const getFileUrl = (id?: string | null) => {
                  if (!id) return ""
                  const cleanId = id.replace(/^\/api\/files\//, "")
                  return `/api/files/${cleanId}`
                }
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="border rounded-2xl p-4 flex flex-col justify-between items-center text-center bg-slate-50">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Employee Photo</span>
                      {employee.photoFileId ? (
                        <div className="flex flex-col items-center gap-2">
                          <Avatar className="h-16 w-16 border-2 border-white shadow">
                            <AvatarImage src={getFileUrl(employee.photoFileId)} />
                            <AvatarFallback>EMP</AvatarFallback>
                          </Avatar>
                          <a href={getFileUrl(employee.photoFileId)} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-1">
                            <Download className="h-3 w-3" /> View Photo
                          </a>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-400 py-4">No photo uploaded</span>
                      )}
                    </div>

                    <div className="border rounded-2xl p-4 flex flex-col justify-between items-center text-center bg-slate-50">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Emirates ID Copy</span>
                      {employee.eidFileId ? (
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center text-indigo-700">
                            <FileText className="h-6 w-6" />
                          </div>
                          <a href={getFileUrl(employee.eidFileId)} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1">
                            <Download className="h-3 w-3" /> View EID Copy
                          </a>
                          <label className="cursor-pointer text-[9px] font-bold text-slate-400 hover:text-indigo-600 flex items-center gap-1 mt-0.5">
                            <Upload className="h-2.5 w-2.5" /> Replace
                            <input type="file" accept="application/pdf,image/*" className="hidden" disabled={!!uploadingDoc} onChange={(e) => handleDirectDocUpload(e, "eid")} />
                          </label>
                        </div>
                      ) : (
                        <label className="cursor-pointer py-3 px-4 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center gap-1 text-slate-600 transition-colors shadow-sm">
                          <Upload className="h-5 w-5 text-indigo-600 mb-1" />
                          <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
                            {uploadingDoc === "eid" ? "Uploading..." : "Upload EID"}
                          </span>
                          <span className="text-[9px] text-slate-400">PDF or Image</span>
                          <input type="file" accept="application/pdf,image/*" className="hidden" disabled={!!uploadingDoc} onChange={(e) => handleDirectDocUpload(e, "eid")} />
                        </label>
                      )}
                    </div>

                    <div className="border rounded-2xl p-4 flex flex-col justify-between items-center text-center bg-slate-50">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Contract File</span>
                      {employee.contractFileId ? (
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-12 w-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                            <FileText className="h-6 w-6" />
                          </div>
                          <a href={getFileUrl(employee.contractFileId)} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-amber-600 hover:underline flex items-center gap-1">
                            <Download className="h-3 w-3" /> View Contract File
                          </a>
                          <label className="cursor-pointer text-[9px] font-bold text-slate-400 hover:text-amber-600 flex items-center gap-1 mt-0.5">
                            <Upload className="h-2.5 w-2.5" /> Replace
                            <input type="file" accept="application/pdf,image/*" className="hidden" disabled={!!uploadingDoc} onChange={(e) => handleDirectDocUpload(e, "contract")} />
                          </label>
                        </div>
                      ) : (
                        <label className="cursor-pointer py-3 px-4 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center gap-1 text-slate-600 transition-colors shadow-sm">
                          <Upload className="h-5 w-5 text-amber-600 mb-1" />
                          <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                            {uploadingDoc === "contract" ? "Uploading..." : "Upload Contract"}
                          </span>
                          <span className="text-[9px] text-slate-400">PDF or Image</span>
                          <input type="file" accept="application/pdf,image/*" className="hidden" disabled={!!uploadingDoc} onChange={(e) => handleDirectDocUpload(e, "contract")} />
                        </label>
                      )}
                    </div>

                    <div className="border rounded-2xl p-4 flex flex-col justify-between items-center text-center bg-slate-50">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Insurance Card</span>
                      {employee.insuranceFileId ? (
                        <div className="flex flex-col items-center gap-2">
                          <div className="h-12 w-12 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                            <FileText className="h-6 w-6" />
                          </div>
                          <a href={getFileUrl(employee.insuranceFileId)} target="_blank" rel="noreferrer" className="text-[10px] font-bold text-emerald-600 hover:underline flex items-center gap-1">
                            <Download className="h-3 w-3" /> View Insurance Card
                          </a>
                          <label className="cursor-pointer text-[9px] font-bold text-slate-400 hover:text-emerald-600 flex items-center gap-1 mt-0.5">
                            <Upload className="h-2.5 w-2.5" /> Replace
                            <input type="file" accept="application/pdf,image/*" className="hidden" disabled={!!uploadingDoc} onChange={(e) => handleDirectDocUpload(e, "insurance")} />
                          </label>
                        </div>
                      ) : (
                        <label className="cursor-pointer py-3 px-4 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl flex flex-col items-center gap-1 text-slate-600 transition-colors shadow-sm">
                          <Upload className="h-5 w-5 text-emerald-600 mb-1" />
                          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                            {uploadingDoc === "insurance" ? "Uploading..." : "Upload Insurance"}
                          </span>
                          <span className="text-[9px] text-slate-400">PDF or Image</span>
                          <input type="file" accept="application/pdf,image/*" className="hidden" disabled={!!uploadingDoc} onChange={(e) => handleDirectDocUpload(e, "insurance")} />
                        </label>
                      )}
                    </div>
                  </div>
                )
              })()}
            </CardContent>
          </Card>

          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0 bg-gradient-to-br from-indigo-50 to-white">
            <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="text-sm font-black uppercase tracking-widest text-indigo-700">Leave Registration</CardTitle>
                <CardDescription>Track yearly leave balances and requests</CardDescription>
              </div>
              <div className="flex items-center gap-3">
                {/* Issue Formal Warning Action */}
                <Dialog open={isMandatoryDialogOpen} onOpenChange={setIsMandatoryDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="border-rose-300 bg-rose-50/50 hover:bg-rose-100 text-rose-700 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
                      <span>Issue Warning</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl p-6 sm:p-8 border-0 shadow-2xl">
                    <DialogHeader className="mb-4">
                      <DialogTitle className="text-xl font-black text-rose-700 tracking-tight flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5 text-rose-600" />
                        Issue Formal Warning
                      </DialogTitle>
                      <DialogDescription className="text-xs text-slate-500">
                        Record an official disciplinary warning on this employee&apos;s profile and generate a Formal Warning Letter PDF.
                      </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleImposeMandatory} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Date of Incident</Label>
                          <Input
                            type="date"
                            required
                            value={mandatoryForm.startDate}
                            onChange={(e) => setMandatoryForm((p) => ({ ...p, startDate: e.target.value }))}
                            className="h-11 rounded-xl"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Date of Issue</Label>
                          <Input
                            type="date"
                            required
                            value={mandatoryForm.endDate}
                            onChange={(e) => setMandatoryForm((p) => ({ ...p, endDate: e.target.value }))}
                            className="h-11 rounded-xl"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Violation Category</Label>
                          <Select
                            value={mandatoryForm.violationCategory}
                            onValueChange={(val) => setMandatoryForm((p) => ({ ...p, violationCategory: val }))}
                          >
                            <SelectTrigger className="h-11 rounded-xl bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Health & Safety Violation">Health &amp; Safety Violation</SelectItem>
                              <SelectItem value="Non-Compliance with Company Procedures">Non-Compliance with Company Procedures</SelectItem>
                              <SelectItem value="Damage to Company Property">Damage to Company Property</SelectItem>
                              <SelectItem value="Breach of Confidentiality">Breach of Confidentiality</SelectItem>
                              <SelectItem value="Repeated Lateness">Repeated Lateness</SelectItem>
                              <SelectItem value="Unauthorized Absence">Unauthorized Absence</SelectItem>
                              <SelectItem value="Professional Misconduct">Professional Misconduct</SelectItem>
                              <SelectItem value="Other">Other</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-1.5">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Disciplinary Action</Label>
                          <Select
                            value={mandatoryForm.disciplinaryAction}
                            onValueChange={(val) => setMandatoryForm((p) => ({ ...p, disciplinaryAction: val }))}
                          >
                            <SelectTrigger className="h-11 rounded-xl bg-white">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Written Warning">Written Warning</SelectItem>
                              <SelectItem value="Wage Deduction">Wage Deduction</SelectItem>
                              <SelectItem value="Disciplinary Suspension">Disciplinary Suspension</SelectItem>
                              <SelectItem value="Contract Termination">Contract Termination</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Description of Violation</Label>
                        <Textarea
                          required
                          rows={2}
                          placeholder="Describe the incident / violation details..."
                          value={mandatoryForm.reason}
                          onChange={(e) => setMandatoryForm((p) => ({ ...p, reason: e.target.value }))}
                          className="rounded-xl resize-none"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Description of Disciplinary Action</Label>
                        <Textarea
                          required
                          rows={3}
                          placeholder="Detail the disciplinary action, corrective requirements, and consequences..."
                          value={mandatoryForm.warningNotice}
                          onChange={(e) => setMandatoryForm((p) => ({ ...p, warningNotice: e.target.value }))}
                          className="rounded-xl resize-none"
                        />
                      </div>

                      <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                        <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Employee Signature (Optional)</Label>
                        <Input
                          type="file"
                          accept="image/*"
                          onChange={handleWarningEmployeeSigUpload}
                          className="h-10 rounded-xl bg-white text-xs"
                        />
                      </div>

                      <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-200">
                        <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Manager Approval (Mandatory)</Label>
                        <SignatureSelector
                          value={mandatoryManagerName}
                          onChange={setMandatoryManagerName}
                          onSignatureChange={(val) => setMandatoryManagerSignature(val || null)}
                          className="rounded-xl h-11 bg-white border border-slate-200 text-slate-900 font-bold text-xs"
                          placeholder="SELECT AUTHORIZED MANAGER..."
                          label="Authorizing Signatory"
                          previewLabel="Signature Preview"
                          largePreview={false}
                        />
                      </div>

                      <div className="pt-3 flex items-center justify-end gap-3 border-t">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setIsMandatoryDialogOpen(false)}
                          className="h-11 px-5 rounded-xl text-xs font-bold"
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={isImposing}
                          className="h-11 px-6 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs uppercase tracking-wider shadow-lg shadow-rose-600/20 flex items-center gap-2"
                        >
                          {isImposing ? "Issuing..." : "Issue Warning"}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>

                <Dialog open={isLeaveDialogOpen} onOpenChange={setIsLeaveDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="bg-indigo-600 hover:bg-indigo-700 rounded-xl">Request Leave</Button>
                  </DialogTrigger>
                <DialogContent className="max-w-2xl bg-white rounded-[2rem] p-8 border-0 shadow-2xl max-h-[90vh] overflow-y-auto custom-scrollbar">
                  <DialogHeader className="mb-2">
                    <DialogTitle className="text-2xl font-black text-slate-800 tracking-tight">Register Leave Application</DialogTitle>
                    <DialogDescription className="text-slate-500">
                      Submit a formal leave request for approval.
                    </DialogDescription>
                  </DialogHeader>
                  
                  {/* Probation Warning Banner */}
                  {isUnderProbation && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-4 flex items-center gap-3 text-amber-800">
                      <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0" />
                      <div className="text-xs">
                        <p className="font-bold">6-Month Probation Active</p>
                        <p className="text-[11px] text-amber-700">
                          Joined on {employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-GB') : 'N/A'}. Annual Leave is disabled during probation.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Balances Banner */}
                  <div className="bg-slate-50/50 border rounded-2xl p-4 grid grid-cols-5 gap-2 mb-4">
                    <div className="text-center border-r border-slate-200 pr-1">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Net Available</p>
                      <p className="text-base font-black text-indigo-600">
                        {accrual.isProbationLocked ? (accrual.accruedTotalToDate ?? 0) : accrual.netAvailable} Days
                      </p>
                      <p className="text-[9px] font-bold text-slate-500 mt-1">
                        {accrual.isProbationLocked ? "Probation" : `Carried: ${accrual.carriedOver}d`}
                      </p>
                    </div>
                    <div className="text-center border-r border-slate-200 pr-1">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Paid Due</p>
                      <p className="text-base font-black text-emerald-600">{employee.paidLeavesDue || 0} Days</p>
                      <p className="text-[9px] font-bold text-slate-500 mt-1">Acc. Unused</p>
                    </div>
                    <div className="text-center border-r border-slate-200 pr-1">
                      <p className="text-[9px] font-bold text-amber-700 uppercase tracking-widest mb-1">Unpaid</p>
                      <p className="text-base font-black text-amber-600">{approvedUnpaid} Days</p>
                      <p className="text-[9px] font-bold text-amber-700 mt-1">Deductible</p>
                    </div>
                    <div className="text-center border-r border-slate-200 pr-1">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Sick</p>
                      <p className="text-base font-black text-rose-500">{balanceSick} Days</p>
                      <p className="text-[9px] font-bold text-slate-500 mt-1">Max: {sickEntitlement}d</p>
                    </div>
                    <div className="text-center">
                      <p className="text-[9px] font-bold text-rose-600 uppercase tracking-widest mb-1">Warning</p>
                      <p className="text-base font-black text-rose-600">{warningLeaveDays} Days</p>
                      <p className="text-[9px] font-bold text-rose-500 mt-1">Disciplinary</p>
                    </div>
                  </div>

                  <form onSubmit={handleRequestLeave} className="space-y-6">
                    <div className="grid grid-cols-1 gap-6">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Leave Category</Label>
                        <Select
                          value={isUnderProbation && leaveForm.type === "Annual Leave" ? "Sick Leave" : leaveForm.type}
                          onValueChange={(val) => setLeaveForm(p => ({...p, type: val}))}
                        >
                          <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-slate-200 font-bold"><SelectValue/></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Annual Leave" disabled={isUnderProbation}>
                              Annual Leave {isUnderProbation ? "(Disabled - Probation Active)" : ""}
                            </SelectItem>
                            <SelectItem value="Sick Leave">Sick Leave</SelectItem>
                            <SelectItem value="Maternity Leave">Maternity Leave</SelectItem>
                            <SelectItem value="Unpaid Leave">Unpaid Leave</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Start Date</Label>
                          <Input type="date" required value={leaveForm.startDate} onChange={e => setLeaveForm(p => ({...p, startDate: e.target.value}))} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-bold" />
                        </div>
                        <div className="space-y-2">
                          <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">End Date</Label>
                          <Input type="date" required value={leaveForm.endDate} onChange={e => setLeaveForm(p => ({...p, endDate: e.target.value}))} className="h-12 rounded-xl bg-slate-50 border-slate-200 font-bold" />
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Reason</Label>
                        <Textarea required value={leaveForm.reason} onChange={e => setLeaveForm(p => ({...p, reason: e.target.value}))} className="min-h-[100px] rounded-xl bg-slate-50 border-slate-200 p-4 font-medium resize-none placeholder:text-slate-300" placeholder="Briefly describe the reason for your leave..." />
                      </div>
                    </div>

                    <div className="space-y-2 pt-2">
                      <Label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Employee Signature</Label>
                      <div className="border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 p-2 overflow-hidden">
                        <SignaturePad value={leaveForm.signature} onChange={(data) => setLeaveForm(p => ({...p, signature: data}))} />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                        <div>
                          <Label className="text-xs font-bold text-slate-800 cursor-pointer">Direct Manager Approval</Label>
                          <p className="text-[10px] text-slate-500 font-medium">Pre-authorize & sign now (Paperless direct approval)</p>
                        </div>
                        <Switch
                          checked={directApproval}
                          onCheckedChange={setDirectApproval}
                        />
                      </div>

                      {directApproval && (
                        <div className="p-4 rounded-2xl bg-[#17686F]/5 border border-[#17686F]/20 space-y-4 animate-in fade-in-50 duration-200">
                          <p className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Manager Digital Endorsement</p>
                          <SignatureSelector
                            value={directManagerName}
                            onChange={setDirectManagerName}
                            onSignatureChange={(val) => setDirectManagerSignature(val || null)}
                            className="rounded-xl h-12 bg-white border border-slate-200 text-[#1D3534] font-bold text-xs"
                            placeholder="SELECT AUTHORIZED MANAGER..."
                            label="Manager Signatory Name"
                            previewLabel="Manager Signature Preview"
                            largePreview={false}
                          />
                        </div>
                      )}
                    </div>
                    
                    <Button 
                      type="submit" 
                      className={`w-full h-14 rounded-2xl text-xs font-black tracking-widest uppercase text-white shadow-xl transition-all hover:scale-[1.01] ${
                        directApproval 
                          ? "bg-gradient-to-r from-emerald-600 to-[#17686F] hover:from-emerald-700 hover:to-[#125358] shadow-emerald-700/20" 
                          : "bg-[#17686F] hover:bg-[#125358] shadow-[#17686F]/20"
                      }`}
                    >
                      {directApproval ? "Submit & Directly Authorize Leave" : "Submit JSF Leave Form"}
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
            <CardContent>
              {/* Primary 5 Official Leave Balance Cards (Exact Match with Employee Portal /emp) */}
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-4">
                {/* 1. Net Available Leave */}
                <div className="bg-gradient-to-br from-[#102A2D] to-[#17686F] text-white p-5 rounded-2xl shadow-md relative overflow-hidden flex flex-col justify-between">
                  <div className="relative z-10">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-300 block">
                        Net Available Leave
                      </span>
                      {accrual.isProbationLocked && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-amber-400/20 text-amber-300 border border-amber-400/30">
                          Probation ({accrual.completedMonths || 0}/6 Mo)
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1.5 mt-2">
                      <span className="text-3xl font-black font-mono tracking-tight text-white">
                        {accrual.isProbationLocked 
                          ? (accrual.accruedTotalToDate ?? 0) 
                          : accrual.netAvailable}
                      </span>
                      <span className="text-xs font-bold text-emerald-200">
                        Days {accrual.isProbationLocked ? "(Accrued)" : ""}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-200/80 mt-2 font-medium leading-relaxed">
                      {accrual.isProbationLocked
                        ? `Accruing 2.5 days/mo • Locked until 6 mo (${accrual.monthsUntilProbationUnlock || 0} mo left)`
                        : `Includes ${accrual.carriedOver || 0} carried over + ${accrual.currentYearAccrued || 0} accrued current year (2.5/mo)`}
                    </p>
                  </div>
                </div>

                {/* 2. Carried-Over Balance */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                    Carried-Over Balance
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-3xl font-black font-mono text-[#102A2D]">
                      {accrual.carriedOver || 0}
                    </span>
                    <span className="text-xs font-bold text-slate-500">Days</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">
                    From Year -1 (Max 30 days rollover)
                  </p>
                </div>

                {/* 3. Paid Leaves Due (Replaced Annual Entitlement 30 Days / Year) */}
                <div className="bg-white p-5 rounded-2xl border border-emerald-200/80 shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 block">
                    Paid Leaves Due
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-3xl font-black font-mono text-emerald-900">
                      {employee.paidLeavesDue || 0}
                    </span>
                    <span className="text-xs font-bold text-slate-500">Days</span>
                  </div>
                  <div className="flex gap-1.5 mt-2">
                    <Button size="sm" onClick={handleEncash} disabled={!(employee.paidLeavesDue > 0)} className="h-6 text-[10px] font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg px-2">
                      Encash
                    </Button>
                    <Button size="sm" onClick={handleRollover} variant="outline" className="h-6 text-[10px] font-bold border-emerald-300 text-emerald-800 hover:bg-emerald-100 rounded-lg px-2">
                      Rollover
                    </Button>
                  </div>
                </div>

                {/* 4. Sick Leave Remaining (45 Days MOHRE, resets on joiningDate anniversary) */}
                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                    Sick Leave Remaining
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-3xl font-black font-mono text-emerald-700">
                      {balanceSick}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ {sickEntitlement} Days</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">
                    Resets yearly from joining date
                  </p>
                </div>

                {/* 5. Warnings */}
                <div className="bg-white p-5 rounded-2xl border border-rose-200 shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-rose-600 block">
                    Warnings
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-3xl font-black font-mono text-rose-600">
                      {warningLeaveDays || 0}
                    </span>
                    <span className="text-xs font-bold text-slate-500">Issued</span>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-2">
                    HR warning triggers
                  </p>
                </div>
              </div>

              {/* Secondary Leave Cards (Consistent with Top Tabs) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <div className="bg-white p-5 rounded-2xl border border-amber-200/80 shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 block">
                    Unpaid Leave Taken
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-3xl font-black font-mono text-amber-800">
                      {approvedUnpaid}
                    </span>
                    <span className="text-xs font-bold text-amber-600">Days (Salary Deductible)</span>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">
                    Maternity Leave
                  </span>
                  <div className="flex items-baseline gap-1.5 mt-2">
                    <span className="text-3xl font-black font-mono text-slate-700">
                      {balanceMaternity}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ {employee.maxMaternityLeave} Days</span>
                  </div>
                </div>
              </div>

              <h4 className="text-xs font-bold uppercase tracking-widest text-slate-500 mb-4">Leave Request History</h4>
              <div className="space-y-3">
                {employee.leaveRequests.length === 0 ? (
                  <p className="text-center text-slate-400 text-sm py-4">No leave history</p>
                ) : employee.leaveRequests.map((req: any) => (
                  <div key={req.id} className="bg-white p-4 rounded-2xl border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-800">{req.type}</span>
                        <Badge variant="outline" className={
                          req.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-600' :
                          req.status === 'REJECTED' ? 'bg-rose-50 text-rose-600' :
                          'bg-amber-50 text-amber-600'
                        }>{req.status}</Badge>
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-full">{req.referenceNumber || "PENDING"}</span>
                        {(req.isMandatory || req.origin === "HR_MANDATORY") && (
                          <Badge variant="outline" className="bg-rose-50 text-rose-600 border-rose-300 font-black text-[9px] uppercase tracking-wider flex items-center gap-1 shadow-sm">
                            <AlertTriangle className="h-3 w-3" /> ⚠️ HR INITIATED — UNPAID ACTION
                          </Badge>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium mt-1">
                        {format(new Date(req.startDate), "dd/MM/yyyy")} to {format(new Date(req.endDate), "dd/MM/yyyy")} 
                        <span className="font-black text-indigo-500 ml-2">({req.days} days)</span>
                        {req.isUnpaid && <span className="font-bold text-amber-700 ml-2">(Unpaid)</span>}
                      </p>
                      <p className="text-[10px] text-slate-400 mt-1 italic">"{req.reason}"</p>
                      {req.warningNotice && (
                        <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
                          <strong className="text-amber-800 font-bold block text-[10px] uppercase tracking-wider flex items-center gap-1">
                            <AlertTriangle className="h-3 w-3 text-amber-600" /> Disciplinary Warning Notice:
                          </strong>
                          <p className="mt-0.5">{req.warningNotice}</p>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {!(req.type === "Warning" || req.isMandatory || req.origin === "HR_MANDATORY") && (
                        <Button variant="outline" size="sm" onClick={() => handleDownloadLeaveForm(req.id)} className="h-8 text-xs font-bold gap-2 text-indigo-600 border-indigo-200 hover:bg-indigo-50">
                          <FileText className="h-3 w-3" /> Form
                        </Button>
                      )}

                      {(req.warningNotice || req.origin === "HR_MANDATORY" || req.isMandatory) && (
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleDownloadWarningLetter(req.id)} 
                          className="h-8 text-xs font-bold gap-2 text-amber-700 border-amber-300 bg-amber-50/50 hover:bg-amber-100/80 shadow-sm"
                          title="Download Official Formal Warning Letter"
                        >
                          <AlertTriangle className="h-3 w-3 text-amber-600" /> Warning Letter
                        </Button>
                      )}
                      
                      {req.status === 'PENDING' && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => openManagementDialog(req.id, "APPROVE")} className="h-8 text-xs font-bold gap-2 text-emerald-600 border-emerald-200 hover:bg-emerald-50">
                            <Check className="h-3 w-3" /> Approve
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => openManagementDialog(req.id, "REJECT")} className="h-8 text-xs font-bold gap-2 text-rose-600 border-rose-200 hover:bg-rose-50">
                            <X className="h-3 w-3" /> Reject
                          </Button>
                        </>
                      )}

                      <Button variant="outline" size="sm" onClick={() => handleDeleteLeave(req.id)} title="Delete / Revoke Leave Request" className="h-8 w-8 p-0 text-slate-400 hover:text-rose-600 border-slate-200 hover:bg-rose-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Audit & Modification History Card */}
          <Card className="rounded-[2.5rem] shadow-xl shadow-slate-200/20 border-0">
            <CardHeader>
              <CardTitle className="text-sm font-black uppercase tracking-widest text-[#17686F]">Modification History</CardTitle>
              <CardDescription>Audit log of changes and actions performed</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-200 before:to-transparent">
                {!employee.auditLogs || employee.auditLogs.length === 0 ? (
                  <p className="text-center text-slate-400 text-sm py-4 italic relative z-10">No modification history found</p>
                ) : (
                  employee.auditLogs.map((log: any) => (
                    <div key={log.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                      <div className="flex items-center justify-center w-10 h-10 rounded-full border-4 border-white bg-slate-50 text-slate-400 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 relative z-10">
                        <Clock className="h-4 w-4" />
                      </div>
                      <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-white p-4 rounded-2xl border shadow-sm transition-all hover:shadow-md hover:border-slate-300">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">{log.action}</span>
                          <span className="text-[10px] text-slate-400 font-bold">{new Date(log.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-sm font-bold text-slate-800">{log.title}</p>
                        {log.details && <p className="text-[11px] text-slate-500 mt-1.5">{log.details}</p>}
                        <div className="mt-3 pt-3 border-t flex justify-between items-center text-[10px]">
                          <span className="text-slate-400 font-bold uppercase tracking-widest">{log.category}</span>
                          <span className="text-slate-500 font-medium">By {log.performedBy}</span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogContent className="sm:max-w-[540px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
          <div className="p-10">
            <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
               <DialogTitle className={`text-2xl font-extrabold tracking-tight ${managementActionType === "REJECT" ? "text-rose-950" : "text-[#1D3534]"}`}>
                 {managementActionType === "REJECT" ? "Management Rejection Sign-off" : "Management Authorization"}
               </DialogTitle>
               <p className={`text-[10px] uppercase font-bold tracking-[0.2em] mt-2 ${managementActionType === "REJECT" ? "text-rose-600" : "text-[#17686F]"}`}>
                 {managementActionType === "REJECT" ? "Formally Endorse & Reject Leave Request" : "Leave Request Approval & Endorsement"}
               </p>
            </DialogHeader>
            
            <div className="space-y-8">
               <div>
                  <SignatureSelector 
                    value={authorizedManagerId} 
                    onChange={setAuthorizedManagerId} 
                    onSignatureChange={(val) => setManagerSignatureImage(val || "")}
                    className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"
                    placeholder="SELECT AUTHORIZED MANAGER..."
                    label="Authorized Manager Name"
                    previewLabel="Signature Preview"
                    largePreview={true}
                  />
               </div>

               <div className="flex flex-col gap-3 pt-4">
                 <Button 
                   onClick={handleManagementDecision} 
                   disabled={isApproving || !authorizedManagerId || !managerSignatureImage} 
                   className={`w-full rounded-2xl h-14 text-white font-bold uppercase text-[12px] tracking-widest shadow-xl transition-all border-0 ${
                     managementActionType === "REJECT"
                       ? "bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-700 hover:to-rose-800 shadow-rose-600/30"
                       : "bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-[#17686F]/30"
                   }`}
                 >
                   {isApproving 
                     ? (managementActionType === "REJECT" ? "Rejecting..." : "Approving...") 
                     : (managementActionType === "REJECT" ? "Sign & Confirm Rejection" : "Authorize & Set Approved")
                   }
                 </Button>
                 <Button variant="ghost" onClick={() => setIsApproveDialogOpen(false)} className="h-10 font-bold text-[10px] uppercase tracking-widest text-slate-300 hover:text-slate-500 hover:bg-transparent transition-all">
                   Discard Action
                 </Button>
               </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
