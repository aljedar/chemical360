"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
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
import { 
  Users, 
  Plus, 
  Briefcase, 
  Search, 
  Trash2, 
  Calendar, 
  FileText, 
  DollarSign, 
  ShieldAlert, 
  Upload, 
  Check, 
  X, 
  PenTool,
  Paperclip,
  Activity,
  Layers,
  MapPin,
  Building,
  Fingerprint,
  FileSpreadsheet,
  Download,
  Printer,
  ChevronRight,
  Sparkles,
  Heart,
  Laptop,
  Car,
  Phone,
  Grid,
  CheckSquare,
  Square,
  Clock
} from "lucide-react"
import { toast } from "sonner"
import { uploadFile } from "@/app/actions/upload"
import { 
  createEmployee, 
  updateEmployee, 
  deleteEmployee, 
  submitLeaveRequest, 
  approveLeaveRequest, 
  rejectLeaveRequest,
  addEmployeeReminder,
  toggleEmployeeReminder
} from "@/app/actions/hr"
import { SignaturePad } from "@/components/ui/signature-pad"
import { HRSpreadsheet } from "./hr-spreadsheet"
import { PageHeader } from "@/components/layout/page-header"
import { COUNTRIES, getFlagUrl } from "@/lib/countries"

interface HRDashboardProps {
  initialEmployees: any[]
}



export default function HRDashboard({ initialEmployees }: HRDashboardProps) {
  const router = useRouter()
  const [employees, setEmployees] = useState(initialEmployees)
  const [selectedEmpId, setSelectedEmpId] = useState<string | null>(
    initialEmployees.length > 0 ? initialEmployees[0].id : null
  )
  const [activeTab, setActiveTab] = useState<"general" | "contact" | "safety" | "car" | "tech">("general")
  const [searchQuery, setSearchQuery] = useState("")
  
  // Quick Filters
  const [deptFilter, setDeptFilter] = useState<string>("ALL")
  const [locFilter, setLocFilter] = useState<string>("ALL")
  const [compFilter, setCompFilter] = useState<string>("ALL")

  // Modals state
    
  // Uploading states
      
  // Action loading states
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  // Custom reminder input
  const [customReminderText, setCustomReminderText] = useState("")
  const [customReminderDate, setCustomReminderDate] = useState("")

const resetLeaveForm = () => {
    setLeaveForm({
      employeeId: selectedEmployee?.id || "",
      type: "Annual Leave",
      startDate: "",
      endDate: "",
      reason: "",
      signature: null
    })
  }

  // Handle Dynamic Addons
  const addAddon = () => {
    if (!addonTemp.type) {
      toast.error("Please specify resource name/type")
      return
    }
    setEmpForm(prev => ({
      ...prev,
      addons: [...prev.addons, { ...addonTemp }]
    }))
    setAddonTemp({ type: "", cost: 0, details: "" })
  }

  const removeAddon = (index: number) => {
    setEmpForm(prev => ({
      ...prev,
      addons: prev.addons.filter((_, idx) => idx !== index)
    }))
  }

  // File Upload Helper
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "photo" | "eid" | "contract") => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)

    try {
      if (type === "photo") setIsUploadingPhoto(true)
      if (type === "eid") setIsUploadingEid(true)
      if (type === "contract") setIsUploadingContract(true)

      const fileUrl = await uploadFile(formData)
      const fileId = fileUrl.split("/").pop() || null

      setEmpForm(prev => ({
        ...prev,
        [type === "photo" ? "photoFileId" : type === "eid" ? "eidFileId" : "contractFileId"]: fileId
      }))

      toast.success(`${file.name} uploaded successfully!`)
    } catch (err: any) {
      console.error(err)
      toast.error("File upload failed.")
    } finally {
      setIsUploadingPhoto(false)
      setIsUploadingEid(false)
      setIsUploadingContract(false)
    }
  }

  // Save/Update Employee Action
  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!empForm.name || !empForm.personalEmail || !empForm.eid) {
      toast.error("Name, Email, and Emirates ID are required.")
      return
    }

    try {
      let res
      if (editingEmployee) {
        res = await updateEmployee(editingEmployee.id, empForm)
      } else {
        res = await createEmployee(empForm)
      }

      if (res.success) {
        toast.success(editingEmployee ? "Employee profile updated!" : "Employee registered successfully!")
        setIsAddEmployeeOpen(false)
        resetEmpForm()
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to save employee profile.")
      }
    } catch (err: any) {
      console.error(err)
      toast.error("An unexpected error occurred.")
    }
  }

  // Launch edit employee form
  const handleEditClick = (employee: any) => {
    const parseDateStr = (d: any) => d ? d.substring(0, 10) : ""
    setEditingEmployee(employee)
    setEmpForm({
      name: employee.name,
      lastName: employee.lastName || "",
      designation: employee.designation || "",
      joiningDate: parseDateStr(employee.joiningDate),
      personalPhone: employee.personalPhone,
      personalEmail: employee.personalEmail,
      address: employee.address,
      department: employee.department,
      company: employee.company || "Al Jedar Tr. LLC",
      location: employee.location || "Dubai Main Office",
      gender: employee.gender || "Male",
      country: employee.country || "India",
      birthDate: parseDateStr(employee.birthDate),
      photoFileId: employee.photoFileId,
      eid: employee.eid,
      eidFileId: employee.eidFileId,
      eidExpiryDate: parseDateStr(employee.eidExpiryDate),
      contractFileId: employee.contractFileId,
      contractExpiryDate: parseDateStr(employee.contractExpiryDate),
      passportId: employee.passportId || "",
      passportIssueDate: parseDateStr(employee.passportIssueDate),
      passportExpiryDate: parseDateStr(employee.passportExpiryDate),
      labourCardId: employee.labourCardId || "",
      labourCardExpiryDate: parseDateStr(employee.labourCardExpiryDate),
      salary: employee.salary,
      insuranceCost: employee.insuranceCost,
      insuranceDetails: employee.insuranceDetails || "",
      leaveAllowance: employee.leaveAllowance,
      leaveTaken: employee.leaveTaken || 0,
      ticketEntitlement: employee.ticketEntitlement || "None",
      ticketTaken: employee.ticketTaken || 0,
      addons: employee.addons.map((a: any) => ({
        type: a.type,
        cost: a.cost,
        details: a.details || ""
      }))
    })
    setIsAddEmployeeOpen(true)
  }

  // Delete employee record
  const handleDeleteClick = async (id: string) => {
    if (!confirm("Are you sure you want to remove this employee record?")) return
    try {
      const res = await deleteEmployee(id)
      if (res.success) {
        toast.success("Employee record deleted.")
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to delete record.")
      }
    } catch (err: any) {
      console.error(err)
      toast.error("Could not delete record.")
    }
  }

  // Add Reminder Action
  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedEmployee) return
    if (!customReminderText || !customReminderDate) {
      toast.error("Please enter both reminder text and date.")
      return
    }

    try {
      const res = await addEmployeeReminder(selectedEmployee.id, customReminderText, customReminderDate)
      if (res.success) {
        toast.success("Compliance reminder added!")
        setCustomReminderText("")
        setCustomReminderDate("")
        window.location.reload()
      } else {
        toast.error("Failed to add reminder.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Could not add reminder.")
    }
  }

  // Toggle Reminder Checkbox
  const handleToggleReminder = async (id: string, currentCompleted: boolean) => {
    try {
      const res = await toggleEmployeeReminder(id, !currentCompleted)
      if (res.success) {
        toast.success("Reminder status updated!")
        window.location.reload()
      } else {
        toast.error("Failed to update status.")
      }
    } catch (err) {
      console.error(err)
      toast.error("Error updating status.")
    }
  }

  // Calculate dynamic business overheads
  const calculateTotalSalary = () => employees.reduce((acc, curr) => acc + curr.salary, 0)
  const calculateTotalInsurance = () => employees.reduce((acc, curr) => acc + curr.insuranceCost, 0)
  const calculateTotalAddons = () => {
    return employees.reduce((acc, curr) => {
      const addonSum = curr.addons?.reduce((s: number, a: any) => s + a.cost, 0) || 0
      return acc + addonSum
    }, 0)
  }
  const calculateTotalOverhead = () => calculateTotalSalary() + calculateTotalInsurance() + calculateTotalAddons()

  // Dynamic leave calculations
  const calculateLeaveDays = (start: string, end: string) => {
    if (!start || !end) return 0
    const sDate = new Date(start)
    const eDate = new Date(end)
    const diffTime = Math.abs(eDate.getTime() - sDate.getTime())
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1
    return isNaN(diffDays) ? 0 : diffDays
  }

  // Submit Leave Request
  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const days = calculateLeaveDays(leaveForm.startDate, leaveForm.endDate)
    
    if (days <= 0) {
      toast.error("Please pick valid leave dates.")
      return
    }

    if (!leaveForm.signature) {
      toast.error("Online paperless signature is required.")
      return
    }

    try {
      const res = await submitLeaveRequest({
        ...leaveForm,
        days
      })

      if (res.success) {
        toast.success("Leave request submitted with online signature!")
        resetLeaveForm()
        window.location.reload()
      } else {
        toast.error(res.message || "Could not submit leave request.")
      }
    } catch (err: any) {
      console.error(err)
      toast.error("Failed to submit request.")
    }
  }

  const handleApproveLeave = async (id: string) => {
    try {
      setActionLoading(id)
      const res = await approveLeaveRequest(id)
      if (res.success) {
        toast.success("Leave request approved and balance updated!")
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to approve request")
      }
    } catch (err: any) {
      console.error(err)
      toast.error("Approval error")
    } finally {
      setActionLoading(null)
    }
  }

  const handleRejectLeave = async (id: string) => {
    if (!confirm("Are you sure you want to reject this request?")) return
    try {
      setActionLoading(id)
      const res = await rejectLeaveRequest(id)
      if (res.success) {
        toast.success("Leave request rejected")
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to reject request")
      }
    } catch (err: any) {
      console.error(err)
      toast.error("Rejection error")
    } finally {
      setActionLoading(null)
    }
  }

  const handleAddAddonInline = async (type: string, cost: number, details: string) => {
    if (!selectedEmployee) return
    
    const updatedAddons = [
      ...selectedEmployee.addons.map((a: any) => ({
        type: a.type,
        cost: parseFloat(a.cost) || 0,
        details: a.details || null
      })),
      { type, cost: parseFloat(cost as any) || 0, details }
    ]

    const payload = {
      name: selectedEmployee.name,
      lastName: selectedEmployee.lastName,
      personalPhone: selectedEmployee.personalPhone,
      personalEmail: selectedEmployee.personalEmail,
      address: selectedEmployee.address,
      department: selectedEmployee.department,
      company: selectedEmployee.company,
      location: selectedEmployee.location,
      gender: selectedEmployee.gender,
      country: selectedEmployee.country,
      birthDate: selectedEmployee.birthDate,
      photoFileId: selectedEmployee.photoFileId,
      eid: selectedEmployee.eid,
      eidFileId: selectedEmployee.eidFileId,
      eidExpiryDate: selectedEmployee.eidExpiryDate,
      contractFileId: selectedEmployee.contractFileId,
      contractExpiryDate: selectedEmployee.contractExpiryDate,
      passportId: selectedEmployee.passportId,
      passportIssueDate: selectedEmployee.passportIssueDate,
      passportExpiryDate: selectedEmployee.passportExpiryDate,
      labourCardId: selectedEmployee.labourCardId,
      labourCardExpiryDate: selectedEmployee.labourCardExpiryDate,
      salary: selectedEmployee.salary,
      insuranceCost: selectedEmployee.insuranceCost,
      insuranceDetails: selectedEmployee.insuranceDetails,
      leaveAllowance: selectedEmployee.leaveAllowance,
      addons: updatedAddons
    }

    setActionLoading("addon-inline")
    try {
      const res = await updateEmployee(selectedEmployee.id, payload)
      if (res.success && res.employee) {
        setEmployees(prev => prev.map(e => e.id === selectedEmployee.id ? { 
          ...e, 
          addons: res.employee.addons 
        } : e))
        toast.success("Asset assigned successfully!")
      } else {
        toast.error(res.message || "Failed to assign asset")
      }
    } catch (err) {
      console.error(err)
      toast.error("Error assigning asset")
    } finally {
      setActionLoading(null)
    }
  }

  const handleRemoveAddonInline = async (addonId: string) => {
    if (!selectedEmployee) return
    if (!confirm("Are you sure you want to remove this asset?")) return

    const updatedAddons = selectedEmployee.addons
      .filter((a: any) => a.id !== addonId)
      .map((a: any) => ({
        type: a.type,
        cost: parseFloat(a.cost) || 0,
        details: a.details || null
      }))

    const payload = {
      name: selectedEmployee.name,
      lastName: selectedEmployee.lastName,
      personalPhone: selectedEmployee.personalPhone,
      personalEmail: selectedEmployee.personalEmail,
      address: selectedEmployee.address,
      department: selectedEmployee.department,
      company: selectedEmployee.company,
      location: selectedEmployee.location,
      gender: selectedEmployee.gender,
      country: selectedEmployee.country,
      birthDate: selectedEmployee.birthDate,
      photoFileId: selectedEmployee.photoFileId,
      eid: selectedEmployee.eid,
      eidFileId: selectedEmployee.eidFileId,
      eidExpiryDate: selectedEmployee.eidExpiryDate,
      contractFileId: selectedEmployee.contractFileId,
      contractExpiryDate: selectedEmployee.contractExpiryDate,
      passportId: selectedEmployee.passportId,
      passportIssueDate: selectedEmployee.passportIssueDate,
      passportExpiryDate: selectedEmployee.passportExpiryDate,
      labourCardId: selectedEmployee.labourCardId,
      labourCardExpiryDate: selectedEmployee.labourCardExpiryDate,
      salary: selectedEmployee.salary,
      insuranceCost: selectedEmployee.insuranceCost,
      insuranceDetails: selectedEmployee.insuranceDetails,
      leaveAllowance: selectedEmployee.leaveAllowance,
      addons: updatedAddons
    }

    setActionLoading("addon-inline")
    try {
      const res = await updateEmployee(selectedEmployee.id, payload)
      if (res.success && res.employee) {
        setEmployees(prev => prev.map(e => e.id === selectedEmployee.id ? { 
          ...e, 
          addons: res.employee.addons 
        } : e))
        toast.success("Asset removed successfully!")
      } else {
        toast.error(res.message || "Failed to remove asset")
      }
    } catch (err) {
      console.error(err)
      toast.error("Error removing asset")
    } finally {
      setActionLoading(null)
    }
  }

  // Filter employees
  const filteredEmployees = employees.filter(emp => {
    const q = searchQuery.toLowerCase()
    
    // Quick filter check
    const matchesDept = deptFilter === "ALL" || emp.department === deptFilter
    const matchesLoc = locFilter === "ALL" || emp.location === locFilter
    const matchesComp = compFilter === "ALL" || emp.company === compFilter

    const matchesSearch = 
      emp.name.toLowerCase().includes(q) ||
      emp.employeeCode.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      (emp.lastName && emp.lastName.toLowerCase().includes(q)) ||
      emp.eid.includes(q)

    return matchesDept && matchesLoc && matchesComp && matchesSearch
  })

  // Format Date for premium display
  const formatDateDisplay = (dateStr: string | null) => {
    if (!dateStr) return "N/A"
    return new Date(dateStr).toLocaleDateString("en-AE", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    })
  }

  // Compliance checker (90-day expiry threshold)
  const getComplianceStatus = (dateStr: string | null) => {
    if (!dateStr) return { label: "UNSPECIFIED", color: "bg-slate-100 text-slate-500 border-slate-200" }
    
    const expiry = new Date(dateStr).getTime()
    const now = new Date().getTime()
    const diff = expiry - now
    const ninetyDays = 90 * 24 * 60 * 60 * 1000

    if (diff < 0) {
      return { label: "EXPIRED", color: "bg-rose-50 text-rose-600 border-rose-200" }
    } else if (diff < ninetyDays) {
      return { label: "EXPIRING SOON", color: "bg-amber-50 text-amber-600 border-amber-200 animate-pulse" }
    } else {
      return { label: "ACTIVE", color: "bg-emerald-50 text-emerald-600 border-emerald-200" }
    }
  }

  // Mock Pay Slip Allowances Calculation
  const mockHousingAllowance = (salary: number) => Math.round(salary * 0.3)
  const mockTransportAllowance = (salary: number) => Math.round(salary * 0.15)
  const mockUtilitiesAllowance = (salary: number) => Math.round(salary * 0.05)
  const mockTotalEarnings = (salary: number) => salary + mockHousingAllowance(salary) + mockTransportAllowance(salary) + mockUtilitiesAllowance(salary)

  // Download Mock WPS SIF File
  const handleDownloadSIF = () => {
    if (!selectedEmployee) return
    
    const corporateBankCode = "JSFB009"
    const creationDate = new Date().toISOString().slice(0,10).replace(/-/g,"")
    const creationTime = new Date().toTimeString().slice(0,5).replace(/:/g,"")
    
    const employeeRecord = `EDR,${selectedEmployee.employeeCode},${selectedEmployee.eid},${selectedEmployee.salary.toFixed(2)},0.00,0.00,${creationDate}`
    const headerRecord = `HDR,${corporateBankCode},${creationDate},${creationTime},1,${selectedEmployee.salary.toFixed(2)}`
    
    const sifContent = `${headerRecord}\n${employeeRecord}`
    
    const blob = new Blob([sifContent], { type: "text/plain;charset=utf-8" })
    const link = document.createElement("a")
    link.href = URL.createObjectURL(blob)
    link.download = `WPS_${selectedEmployee.employeeCode}_${creationDate}.sif`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    toast.success("SIF Bank Transfer File Generated and Downloaded!")
  }

  return (
    <div className="space-y-8 py-6 max-w-[1600px] mx-auto px-4 font-sans antialiased text-slate-800">
      
      {/* 🚀 Header & Create Module Trigger */}
      <PageHeader
        tagline="HUMAN RESOURCES MATRIX"
        title="HR COCKPIT"
        description="Enterprise Management Workspace, Compliance Reminders Locker & Financial Ledger Control"
        icon={Users}
      >
        <Button onClick={() => router.push('/dashboard/hr/employee/new')} className="rounded-2xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest gap-2 h-14 px-8 shadow-xl shadow-[#17686F]/20 transition-all duration-300 transform hover:scale-[1.02]">
              <Plus className="h-4 w-4" />
              Add Employee
            </Button>
      </PageHeader>

      {/* 📊 Top Business Statistics Ribbon with SVG Cost Ring */}
      <div className="grid gap-6 grid-cols-1 lg:grid-cols-4">
        
        {/* Dynamic Nested Radial Ring */}
        <Card className="rounded-[2.5rem] border-0 shadow-lg bg-white p-6 col-span-1 lg:col-span-2 flex flex-col sm:flex-row items-center gap-6 justify-between border border-slate-100/60">
          <div className="space-y-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F] bg-[#17686F]/5 px-3 py-1 rounded-full">
              Labour Resource Overhead
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-2">
              AED {calculateTotalOverhead().toLocaleString()}
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Base salary + Corporate assets + Insurance overhead.
            </p>
            <div className="flex gap-4 pt-2 text-[10px] font-black uppercase tracking-wide">
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-[#17686F] rounded-full" /> Base ({Math.round((calculateTotalSalary()/calculateTotalOverhead())*100)}%)</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-emerald-500 rounded-full" /> Insurance ({Math.round((calculateTotalInsurance()/calculateTotalOverhead())*100)}%)</span>
              <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 bg-indigo-500 rounded-full" /> Assets ({Math.round((calculateTotalAddons()/calculateTotalOverhead())*100)}%)</span>
            </div>
          </div>

          {/* SVG nested rings */}
          <div className="relative h-32 w-32 shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              {/* Outer Ring - Salary */}
              <circle cx="64" cy="64" r="48" fill="none" stroke="#f1f5f9" strokeWidth="12" />
              <circle cx="64" cy="64" r="48" fill="none" stroke="#17686F" strokeWidth="12" strokeDasharray="301.5" strokeDashoffset={301.5 - (301.5 * (calculateTotalSalary() / Math.max(1, calculateTotalOverhead())))} />
              
              {/* Middle Ring - Insurance */}
              <circle cx="64" cy="64" r="32" fill="none" stroke="#f1f5f9" strokeWidth="10" />
              <circle cx="64" cy="64" r="32" fill="none" stroke="#10b981" strokeWidth="10" strokeDasharray="201" strokeDashoffset={201 - (201 * (calculateTotalInsurance() / Math.max(1, calculateTotalOverhead())))} />
              
              {/* Inner Ring - Assets */}
              <circle cx="64" cy="64" r="18" fill="none" stroke="#f1f5f9" strokeWidth="8" />
              <circle cx="64" cy="64" r="18" fill="none" stroke="#6366f1" strokeWidth="8" strokeDasharray="113" strokeDashoffset={113 - (113 * (calculateTotalAddons() / Math.max(1, calculateTotalOverhead())))} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <Users className="h-5 w-5 text-slate-400" />
            </div>
          </div>
        </Card>

        {/* Total Active Profiles */}
        <Card className="rounded-[2.5rem] border-0 shadow-lg bg-white p-6 flex flex-col justify-between border border-slate-100/60">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Registered Directory</span>
              <div className="text-4xl font-black text-slate-900 mt-2">{employees.length}</div>
            </div>
            <span className="h-10 w-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500">
              <Building className="h-5 w-5" />
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-4">
            Active corporate employee profiles
          </p>
        </Card>

        {/* Compliance Risk Card */}
        {(() => {
          const expiringDocs = employees.filter(e => {
            const getDaysDiff = (dateStr: string | null) => {
              if (!dateStr) return 999
              return (new Date(dateStr).getTime() - new Date().getTime()) / (24 * 60 * 60 * 1000)
            }
            return getDaysDiff(e.eidExpiryDate) < 90 || getDaysDiff(e.passportExpiryDate) < 90 || getDaysDiff(e.contractExpiryDate) < 90
          }).length

          return (
            <Card className="rounded-[2.5rem] border-0 shadow-lg bg-white p-6 flex flex-col justify-between border border-slate-100/60">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Compliance Triggers</span>
                  <div className="text-4xl font-black text-slate-900 mt-2">{expiringDocs}</div>
                </div>
                <span className={`h-10 w-10 rounded-2xl flex items-center justify-center ${expiringDocs > 0 ? "bg-amber-50 text-amber-500" : "bg-emerald-50 text-emerald-500"}`}>
                  <ShieldAlert className="h-5 w-5" />
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-4 flex items-center gap-1">
                {expiringDocs > 0 ? (
                  <span className="text-amber-600 font-black">Requires document renewal attention</span>
                ) : (
                  <span className="text-emerald-600 font-black">All credentials completely active</span>
                )}
              </p>
            </Card>
          )
        })()}

      </div>

      {/* 🗃️ HR Spreadsheet Deck */}
      <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150 fill-mode-both">
        <HRSpreadsheet 
          employees={filteredEmployees}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          onEdit={(emp) => handleEditClick(emp)}
          onDelete={(id) => handleDeleteClick(id)}
        />
      </div>

    </div>
  )
}
