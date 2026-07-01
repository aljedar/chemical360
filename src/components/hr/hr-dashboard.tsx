"use client"

import React, { useState, useEffect } from "react"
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
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any | null>(null)

  // Uploading states
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isUploadingEid, setIsUploadingEid] = useState(false)
  const [isUploadingContract, setIsUploadingContract] = useState(false)

  // Action loading states
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  
  // Custom reminder input
  const [customReminderText, setCustomReminderText] = useState("")
  const [customReminderDate, setCustomReminderDate] = useState("")

  // Form states - Employee
  const [empForm, setEmpForm] = useState({
    name: "",
    lastName: "",
    designation: "",
    joiningDate: "",
    personalPhone: "",
    personalEmail: "",
    address: "",
    department: "Administrative" as any,
    company: "Al Jedar Tr. LLC",
    location: "Dubai Main Office",
    gender: "Male",
    country: "India",
    birthDate: "",
    photoFileId: "" as string | null,
    eid: "",
    eidFileId: "" as string | null,
    eidExpiryDate: "",
    contractFileId: "" as string | null,
    contractExpiryDate: "",
    passportId: "",
    passportIssueDate: "",
    passportExpiryDate: "",
    labourCardId: "",
    labourCardExpiryDate: "",
    salary: 0,
    insuranceCost: 0,
    insuranceDetails: "",
    leaveAllowance: 30,
    leaveTaken: 0,
    ticketEntitlement: "None",
    ticketTaken: 0,
    addons: [] as Array<{ type: string; cost: number; details: string }>
  })

  // Add-on helper form
  const [addonTemp, setAddonTemp] = useState({ type: "", cost: 0, details: "" })

  // Form states - Leave Request
  const [leaveForm, setLeaveForm] = useState({
    employeeId: "",
    type: "Annual Leave",
    startDate: "",
    endDate: "",
    reason: "",
    signature: null as string | null
  })

  const selectedEmployee = employees.find(e => e.id === selectedEmpId) || employees[0]

  useEffect(() => {
    if (selectedEmployee) {
      setLeaveForm(prev => ({ ...prev, employeeId: selectedEmployee.id }))
    }
  }, [selectedEmpId])

  const resetEmpForm = () => {
    setEmpForm({
      name: "",
      lastName: "",
      designation: "",
      joiningDate: "",
      personalPhone: "",
      personalEmail: "",
      address: "",
      department: "Administrative",
      company: "Al Jedar Tr. LLC",
      location: "Dubai Main Office",
      gender: "Male",
      country: "India",
      birthDate: "",
      photoFileId: "",
      eid: "",
      eidFileId: "",
      eidExpiryDate: "",
      contractFileId: "",
      contractExpiryDate: "",
      passportId: "",
      passportIssueDate: "",
      passportExpiryDate: "",
      labourCardId: "",
      labourCardExpiryDate: "",
      salary: 0,
      insuranceCost: 0,
      insuranceDetails: "",
      leaveAllowance: 30,
      leaveTaken: 0,
      ticketEntitlement: "None",
      ticketTaken: 0,
      addons: []
    })
    setAddonTemp({ type: "", cost: 0, details: "" })
    setEditingEmployee(null)
  }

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
        <Dialog open={isAddEmployeeOpen} onOpenChange={(open) => {
          setIsAddEmployeeOpen(open)
          if (!open) resetEmpForm()
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-2xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest gap-2 h-14 px-8 shadow-xl shadow-[#17686F]/20 transition-all duration-300 transform hover:scale-[1.02]">
              <Plus className="h-4 w-4" /> Add Employee
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-6xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
            <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative shrink-0">
               <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
               <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
               <div className="relative z-10 flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                     <Users className="h-6 w-6 text-emerald-400" />
                  </div>
                  <div>
                     <h2 className="text-2xl font-black tracking-tight">{editingEmployee ? "Edit Employee Profile" : "Register Employee Profile"}</h2>
                     <p className="text-white/60 text-sm font-medium">Compliance Lockers & Amortized Resources</p>
                  </div>
               </div>
            </div>

            <div className="p-8 overflow-y-auto flex-1">
              <form onSubmit={handleSaveEmployee} className="space-y-6">

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  {/* Left Column */}
                  <div className="space-y-8">
                    {/* Personal Information */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Personal Information</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name" className="text-[10px] uppercase font-black tracking-widest text-slate-400">First Name</Label>
                        <Input id="name" value={empForm.name} onChange={e => setEmpForm(p => ({ ...p, name: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Last Name</Label>
                        <Input id="lastName" value={empForm.lastName} onChange={e => setEmpForm(p => ({ ...p, lastName: e.target.value }))} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="designation" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Designation</Label>
                        <Input id="designation" value={empForm.designation} onChange={e => setEmpForm(p => ({ ...p, designation: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="joiningDate" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Joining Date</Label>
                        <Input id="joiningDate" type="date" value={empForm.joiningDate} onChange={e => setEmpForm(p => ({ ...p, joiningDate: e.target.value }))} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Personal Phone</Label>
                        <Input id="phone" value={empForm.personalPhone} onChange={e => setEmpForm(p => ({ ...p, personalPhone: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Personal Email</Label>
                        <Input id="email" type="email" value={empForm.personalEmail} onChange={e => setEmpForm(p => ({ ...p, personalEmail: e.target.value }))} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-2">
                        <Label htmlFor="gender" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Gender</Label>
                        <Select value={empForm.gender} onValueChange={(val: any) => setEmpForm(p => ({ ...p, gender: val }))}>
                          <SelectTrigger className="rounded-xl h-12 bg-slate-50 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534]"><SelectValue placeholder="Gender" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="country" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Country</Label>
                        <Select value={empForm.country} onValueChange={(val: any) => setEmpForm(p => ({ ...p, country: val }))}>
                          <SelectTrigger className="rounded-xl h-12 bg-slate-50 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534]"><SelectValue placeholder="Country" /></SelectTrigger>
                          <SelectContent>
                            {COUNTRIES.map(c => (
                              <SelectItem key={c.code} value={c.name}>
                                <div className="flex items-center">
                                  <img src={getFlagUrl(c.name)} alt={c.name} className="h-3 w-4 mr-2 object-cover rounded-[1px] shadow-sm" />
                                  {c.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="birthDate" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Birth Date</Label>
                        <Input id="birthDate" type="date" value={empForm.birthDate} onChange={e => setEmpForm(p => ({ ...p, birthDate: e.target.value }))} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Residential Address</Label>
                      <Textarea id="address" value={empForm.address} onChange={e => setEmpForm(p => ({ ...p, address: e.target.value }))} required rows={3} />
                    </div>
                  </div>
                    
                    {/* Compliance Lockers */}
                    <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Compliance & Verification Dates</h3>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Emirates ID No</Label>
                      <Input value={empForm.eid} onChange={e => setEmpForm(p => ({ ...p, eid: e.target.value }))} placeholder="784-1992-1234567-1" required />
                    </div>
                    <div className="space-y-2">
                      <Label>EID Expiry</Label>
                      <Input type="date" value={empForm.eidExpiryDate} onChange={e => setEmpForm(p => ({ ...p, eidExpiryDate: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Contract Expiry</Label>
                      <Input type="date" value={empForm.contractExpiryDate} onChange={e => setEmpForm(p => ({ ...p, contractExpiryDate: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Labour Card ID</Label>
                      <Input value={empForm.labourCardId} onChange={e => setEmpForm(p => ({ ...p, labourCardId: e.target.value }))} placeholder="LBC-908123" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label>Passport ID</Label>
                      <Input value={empForm.passportId} onChange={e => setEmpForm(p => ({ ...p, passportId: e.target.value }))} placeholder="P-908234" />
                    </div>
                    <div className="space-y-2">
                      <Label>Passport Issue</Label>
                      <Input type="date" value={empForm.passportIssueDate} onChange={e => setEmpForm(p => ({ ...p, passportIssueDate: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Passport Expiry</Label>
                      <Input type="date" value={empForm.passportExpiryDate} onChange={e => setEmpForm(p => ({ ...p, passportExpiryDate: e.target.value }))} />
                    </div>
                    <div className="space-y-2">
                      <Label>Labour Card Expiry</Label>
                      <Input type="date" value={empForm.labourCardExpiryDate} onChange={e => setEmpForm(p => ({ ...p, labourCardExpiryDate: e.target.value }))} />
                    </div>
                  </div>
                </div>
                  </div>
                  
                  {/* Right Column */}
                  <div className="space-y-8">
                    {/* Corporate & Financials */}
                    <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Employment & Financials</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="company" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Company</Label>
                        <Select value={empForm.company} onValueChange={(val: any) => setEmpForm(p => ({ ...p, company: val }))}>
                          <SelectTrigger className="rounded-xl h-12 bg-slate-50 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534]"><SelectValue placeholder="Company" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Al Jedar Tr. LLC">Al Jedar Tr. LLC</SelectItem>
                            <SelectItem value="JSF Groups Private Ltd">JSF Groups Private Ltd</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Location</Label>
                        <Select value={empForm.location} onValueChange={(val: any) => setEmpForm(p => ({ ...p, location: val }))}>
                          <SelectTrigger className="rounded-xl h-12 bg-slate-50 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534]"><SelectValue placeholder="Location" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Dubai Main Office">Dubai Main Office</SelectItem>
                            <SelectItem value="Sharjah Branch Office">Sharjah Branch Office</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="dept" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Department</Label>
                        <Select value={empForm.department} onValueChange={(val: any) => setEmpForm(p => ({ ...p, department: val }))}>
                          <SelectTrigger className="rounded-xl h-12 bg-slate-50 border-slate-200 focus:border-[#17686F] focus:ring-[#17686F]/20 transition-all font-bold text-sm text-[#1D3534]"><SelectValue placeholder="Department" /></SelectTrigger>
                          <SelectContent>
                            {["Administrative", "Quality", "Fabrication", "Management", "Engineering"].map(d => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="salary" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Monthly Base Salary (AED)</Label>
                        <Input id="salary" type="number" value={empForm.salary || ""} onChange={e => setEmpForm(p => ({ ...p, salary: parseFloat(e.target.value) || 0 }))} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="insuranceCost" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Insurance Cost (AED/mo)</Label>
                        <Input id="insuranceCost" type="number" value={empForm.insuranceCost || ""} onChange={e => setEmpForm(p => ({ ...p, insuranceCost: parseFloat(e.target.value) || 0 }))} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="leaveAllowance" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Leave Entitlement (Days)</Label>
                        <Input id="leaveAllowance" type="number" value={empForm.leaveAllowance} onChange={e => setEmpForm(p => ({ ...p, leaveAllowance: parseInt(e.target.value) || 30 }))} required />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="insuranceDetails" className="text-[10px] uppercase font-black tracking-widest text-slate-400">Insurance Health Details</Label>
                      <Input id="insuranceDetails" value={empForm.insuranceDetails} onChange={e => setEmpForm(p => ({ ...p, insuranceDetails: e.target.value }))} placeholder="AXA Gold Premium, Card ID #8921" />
                    </div>
                  </div>
                
                    
                    {/* Upload Section */}
                    <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Document Lockers Upload</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[120px]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Employee Photo</span>
                      {empForm.photoFileId ? (
                        <div className="flex items-center justify-center gap-2 bg-slate-50 p-2 rounded-xl border">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={`/api/files/${empForm.photoFileId}`} />
                            <AvatarFallback>EMP</AvatarFallback>
                          </Avatar>
                          <span className="text-[10px] font-bold text-emerald-600 uppercase">Linked</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-3 rounded-xl border flex flex-col items-center gap-1">
                          <Upload className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {isUploadingPhoto ? "Uploading..." : "Upload Photo"}
                          </span>
                          <input type="file" accept="image/*" onChange={e => handleFileUpload(e, "photo")} className="hidden" />
                        </label>
                      )}
                    </div>

                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[120px]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Emirates ID Copy</span>
                      {empForm.eidFileId ? (
                        <div className="flex items-center justify-center gap-2 bg-slate-50 p-2 rounded-xl border">
                          <FileText className="h-5 w-5 text-indigo-600" />
                          <span className="text-[10px] font-bold text-emerald-600 uppercase">EID PDF Linked</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-3 rounded-xl border flex flex-col items-center gap-1">
                          <Upload className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {isUploadingEid ? "Uploading..." : "Upload EID Document"}
                          </span>
                          <input type="file" accept="application/pdf,image/*" onChange={e => handleFileUpload(e, "eid")} className="hidden" />
                        </label>
                      )}
                    </div>

                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[120px]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Contract File</span>
                      {empForm.contractFileId ? (
                        <div className="flex items-center justify-center gap-2 bg-slate-50 p-2 rounded-xl border">
                          <FileText className="h-5 w-5 text-amber-600" />
                          <span className="text-[10px] font-bold text-emerald-600 uppercase">Contract Linked</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-3 rounded-xl border flex flex-col items-center gap-1">
                          <Upload className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {isUploadingContract ? "Uploading..." : "Upload Contract"}
                          </span>
                          <input type="file" accept="application/pdf,image/*" onChange={e => handleFileUpload(e, "contract")} className="hidden" />
                        </label>
                      )}
                    </div>
                  </div>
                </div>
                    
                    {/* Resource Overheads Addons */}
                    <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Hardware & Resource Add-ons</h3>
                  <div className="grid grid-cols-3 gap-4 items-end bg-slate-50 p-6 rounded-2xl border border-slate-100">
                    <div className="space-y-2">
                      <Label>Add-on Name/Type</Label>
                      <Input value={addonTemp.type} onChange={e => setAddonTemp(p => ({ ...p, type: e.target.value }))} placeholder="Laptop, Car Lease, SIM" />
                    </div>
                    <div className="space-y-2">
                      <Label>Monthly Overhead Cost (AED)</Label>
                      <Input type="number" value={addonTemp.cost || ""} onChange={e => setAddonTemp(p => ({ ...p, cost: parseFloat(e.target.value) || 0 }))} placeholder="150" />
                    </div>
                    <Button type="button" onClick={addAddon} className="rounded-xl bg-slate-900 text-white uppercase text-[10px] tracking-wider h-11">
                      Add Resource
                    </Button>
                  </div>

                  {empForm.addons.length > 0 && (
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-2">
                      {empForm.addons.map((addon, idx) => (
                        <div key={idx} className="flex justify-between items-center p-3 border rounded-xl bg-white shadow-sm">
                          <div>
                            <p className="text-xs font-black uppercase tracking-tight text-slate-900">{addon.type}</p>
                            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">AED {addon.cost}/mo</p>
                          </div>
                          <Button type="button" variant="ghost" size="icon" onClick={() => removeAddon(idx)} className="text-red-500 hover:bg-red-50 h-8 w-8 rounded-lg">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-6 border-t shrink-0">
                  <Button type="button" variant="outline" onClick={() => { setIsAddEmployeeOpen(false); resetEmpForm(); }} className="rounded-xl h-12 uppercase text-xs tracking-wider">
                    Cancel
                  </Button>
                  <Button type="submit" className="rounded-xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-12 px-8">
                    {editingEmployee ? "Update Profile" : "Register Employee"}
                  </Button>
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>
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
