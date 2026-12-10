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
  const selectedEmployee = employees.find((e: any) => e.id === selectedEmpId) || null
  const [activeTab, setActiveTab] = useState<"general" | "contact" | "safety" | "car" | "tech">("general")
  const [searchQuery, setSearchQuery] = useState("")
  
  // Quick Filters
  const [statusFilter, setStatusFilter] = useState<"ACTIVE" | "DEACTIVATED" | "ALL">("ACTIVE")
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


  
  // Launch edit employee form
  const handleEditClick = (employee: any) => {
    router.push(`/dashboard/hr/employee/${employee.id}/edit`)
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

  // Calculate dynamic business overheads including UAE Allowances (Active employees only)
  const activeEmployees = employees.filter(e => (e.status || "ACTIVE") === "ACTIVE")
  const calculateTotalSalary = () => activeEmployees.reduce((acc, curr) => {
    const allowanceSum = curr.allowances?.reduce((s: number, a: any) => s + (a.amount || 0), 0) || 0
    return acc + (curr.salary || 0) + allowanceSum
  }, 0)
  const calculateTotalInsurance = () => activeEmployees.reduce((acc, curr) => acc + (curr.insuranceCost || 0), 0)
  const calculateTotalAddons = () => {
    return activeEmployees.reduce((acc, curr) => {
      const addonSum = curr.addons?.reduce((s: number, a: any) => s + a.cost, 0) || 0
      return acc + addonSum
    }, 0)
  }
  const calculateTotalOverhead = () => calculateTotalSalary() + calculateTotalInsurance() + calculateTotalAddons()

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
    const empStatus = emp.status || "ACTIVE"
    const matchesStatus = statusFilter === "ALL" || empStatus === statusFilter
    const matchesDept = deptFilter === "ALL" || emp.department === deptFilter
    const matchesLoc = locFilter === "ALL" || emp.location === locFilter
    const matchesComp = compFilter === "ALL" || emp.company === compFilter

    const matchesSearch = 
      (emp.name?.toLowerCase() || "").includes(q) ||
      (emp.employeeCode?.toLowerCase() || "").includes(q) ||
      (emp.internalId?.toLowerCase() || "").includes(q) ||
      (emp.department?.toLowerCase() || "").includes(q) ||
      (emp.lastName?.toLowerCase() || "").includes(q) ||
      (emp.eid || "").includes(q)

    return matchesStatus && matchesDept && matchesLoc && matchesComp && matchesSearch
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
        
        {/* 1. Monthly Salaries Allocation */}
        <Card className="rounded-[2.5rem] border-0 shadow-lg bg-white p-6 flex flex-col justify-between border border-slate-100/60">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F] bg-[#17686F]/5 px-3 py-1 rounded-full">
                Monthly Salaries
              </span>
              <div className="text-3xl font-black text-slate-900 tracking-tight mt-3">
                AED {calculateTotalSalary().toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <span className="h-10 w-10 rounded-2xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
              <DollarSign className="h-5 w-5" />
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-4">
            Base payroll allocation{calculateTotalAddons() > 0 ? ` (+ AED ${calculateTotalAddons().toLocaleString()} assets)` : ""}
          </p>
        </Card>

        {/* 2. Monthly Insurance Cost Allocation */}
        <Card className="rounded-[2.5rem] border-0 shadow-lg bg-white p-6 flex flex-col justify-between border border-slate-100/60">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                Monthly Insurance Cost
              </span>
              <div className="text-3xl font-black text-emerald-700 tracking-tight mt-3">
                AED {calculateTotalInsurance().toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </div>
            <span className="h-10 w-10 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
              <ShieldAlert className="h-5 w-5" />
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-4">
            Separate employee insurance allocation
          </p>
        </Card>

        {/* Total Active Profiles */}
        <Card className="rounded-[2.5rem] border-0 shadow-lg bg-white p-6 flex flex-col justify-between border border-slate-100/60">
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Registered Directory</span>
              <div className="text-4xl font-black text-slate-900 mt-2">{activeEmployees.length}</div>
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
          const expiringDocs = activeEmployees.filter(e => {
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
      <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-150 fill-mode-both space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="inline-flex items-center gap-1.5 rounded-xl bg-white p-1 border border-slate-200 shadow-sm">
            {(
              [
                { value: "ACTIVE", label: `Active (${activeEmployees.length})` },
                { value: "DEACTIVATED", label: `Inactive (${employees.length - activeEmployees.length})` },
                { value: "ALL", label: `All (${employees.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all ${
                  statusFilter === opt.value
                    ? "bg-[#17686F] text-white shadow-sm"
                    : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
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
