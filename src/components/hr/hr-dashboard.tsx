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
    addons: [] as Array<{ type: string; cost: number; details: string }>
  })

  // Add-on helper form
  const [addonTemp, setAddonTemp] = useState({ type: "", cost: 0, details: "" })

  // Form states - Leave Request
  const [leaveForm, setLeaveForm] = useState({
    employeeId: "",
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
      addons: []
    })
    setAddonTemp({ type: "", cost: 0, details: "" })
    setEditingEmployee(null)
  }

  const resetLeaveForm = () => {
    setLeaveForm({
      employeeId: selectedEmployee?.id || "",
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
          <DialogContent className="max-w-3xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col">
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
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Personal Information */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Personal Information</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">First Name</Label>
                        <Input id="name" value={empForm.name} onChange={e => setEmpForm(p => ({ ...p, name: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="lastName">Last Name</Label>
                        <Input id="lastName" value={empForm.lastName} onChange={e => setEmpForm(p => ({ ...p, lastName: e.target.value }))} />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">Personal Phone</Label>
                        <Input id="phone" value={empForm.personalPhone} onChange={e => setEmpForm(p => ({ ...p, personalPhone: e.target.value }))} required />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">Personal Email</Label>
                        <Input id="email" type="email" value={empForm.personalEmail} onChange={e => setEmpForm(p => ({ ...p, personalEmail: e.target.value }))} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-2">
                        <Label htmlFor="gender">Gender</Label>
                        <Select value={empForm.gender} onValueChange={(val: any) => setEmpForm(p => ({ ...p, gender: val }))}>
                          <SelectTrigger><SelectValue placeholder="Gender" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Male">Male</SelectItem>
                            <SelectItem value="Female">Female</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="country">Country</Label>
                        <Select value={empForm.country} onValueChange={(val: any) => setEmpForm(p => ({ ...p, country: val }))}>
                          <SelectTrigger><SelectValue placeholder="Country" /></SelectTrigger>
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
                        <Label htmlFor="birthDate">Birth Date</Label>
                        <Input id="birthDate" type="date" value={empForm.birthDate} onChange={e => setEmpForm(p => ({ ...p, birthDate: e.target.value }))} />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address">Residential Address</Label>
                      <Textarea id="address" value={empForm.address} onChange={e => setEmpForm(p => ({ ...p, address: e.target.value }))} required rows={3} />
                    </div>
                  </div>

                  {/* Corporate & Financials */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Employment & Financials</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="company">Company</Label>
                        <Select value={empForm.company} onValueChange={(val: any) => setEmpForm(p => ({ ...p, company: val }))}>
                          <SelectTrigger><SelectValue placeholder="Company" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Al Jedar Tr. LLC">Al Jedar Tr. LLC</SelectItem>
                            <SelectItem value="JSF Groups Private Ltd">JSF Groups Private Ltd</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="location">Location</Label>
                        <Select value={empForm.location} onValueChange={(val: any) => setEmpForm(p => ({ ...p, location: val }))}>
                          <SelectTrigger><SelectValue placeholder="Location" /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Dubai Main Office">Dubai Main Office</SelectItem>
                            <SelectItem value="Sharjah Branch Office">Sharjah Branch Office</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="dept">Department</Label>
                        <Select value={empForm.department} onValueChange={(val: any) => setEmpForm(p => ({ ...p, department: val }))}>
                          <SelectTrigger><SelectValue placeholder="Department" /></SelectTrigger>
                          <SelectContent>
                            {["Administrative", "Quality", "Fabrication", "Management", "Engineering"].map(d => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="salary">Monthly Base Salary (AED)</Label>
                        <Input id="salary" type="number" value={empForm.salary || ""} onChange={e => setEmpForm(p => ({ ...p, salary: parseFloat(e.target.value) || 0 }))} required />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="insuranceCost">Insurance Cost (AED/mo)</Label>
                        <Input id="insuranceCost" type="number" value={empForm.insuranceCost || ""} onChange={e => setEmpForm(p => ({ ...p, insuranceCost: parseFloat(e.target.value) || 0 }))} />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="leaveAllowance">Leave Allowance (Days)</Label>
                        <Input id="leaveAllowance" type="number" value={empForm.leaveAllowance} onChange={e => setEmpForm(p => ({ ...p, leaveAllowance: parseInt(e.target.value) || 30 }))} required />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="insuranceDetails">Insurance Health Details</Label>
                      <Input id="insuranceDetails" value={empForm.insuranceDetails} onChange={e => setEmpForm(p => ({ ...p, insuranceDetails: e.target.value }))} placeholder="AXA Gold Premium, Card ID #8921" />
                    </div>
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

      {/* 🗃️ Primary Three-Column Workspace Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* ========================================================
            COLUMN 1: REGISTRY DIRECTORY DECK (col-span-3)
            ======================================================== */}
        <div className="lg:col-span-3 space-y-6">
          <Card className="rounded-[2rem] border-0 shadow-xl bg-white border border-slate-100 p-6 space-y-4">
            <h2 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2 flex items-center justify-between">
              <span>Talent Directory</span>
              <span className="bg-[#17686F]/10 text-[#17686F] px-2 py-0.5 rounded-md text-[9px]">
                {filteredEmployees.length} profiles
              </span>
            </h2>

            {/* Quick search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-9 h-11 rounded-xl bg-slate-50 border-0 focus-visible:ring-1 focus-visible:ring-[#17686F]/30"
              />
            </div>

            {/* Quick Filters */}
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Department</Label>
              <Select value={deptFilter} onValueChange={setDeptFilter}>
                <SelectTrigger className="h-10 rounded-xl bg-slate-50 border-0 text-xs font-semibold">
                  <SelectValue placeholder="Department" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Departments</SelectItem>
                  {["Administrative", "Quality", "Fabrication", "Management", "Engineering"].map(d => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Company</Label>
                <Select value={compFilter} onValueChange={setCompFilter}>
                  <SelectTrigger className="h-9 rounded-xl bg-slate-50 border-0 text-[10px] font-semibold">
                    <SelectValue placeholder="Company" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Companies</SelectItem>
                    <SelectItem value="Al Jedar Tr. LLC">Al Jedar LLC</SelectItem>
                    <SelectItem value="JSF Groups Private Ltd">JSF Groups</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">Location</Label>
                <Select value={locFilter} onValueChange={setLocFilter}>
                  <SelectTrigger className="h-9 rounded-xl bg-slate-50 border-0 text-[10px] font-semibold">
                    <SelectValue placeholder="Location" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Offices</SelectItem>
                    <SelectItem value="Dubai Main Office">Dubai</SelectItem>
                    <SelectItem value="Sharjah Branch Office">Sharjah</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Employee deck scrolling roster */}
            <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1 scrollbar-thin">
              {filteredEmployees.map(emp => {
                const isActive = emp.id === selectedEmpId
                const flagUrl = getFlagUrl(emp.country || "")

                return (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmpId(emp.id)}
                    className={`w-full text-left p-4 rounded-2xl flex items-center gap-3 transition-all duration-300 transform border text-xs ${
                      isActive 
                        ? "bg-[#17686F]/10 border-[#17686F]/30 scale-[1.02] shadow-md shadow-[#17686F]/5" 
                        : "bg-white hover:bg-slate-50 border-slate-100"
                    }`}
                  >
                    <Avatar className="h-10 w-10 rounded-xl shrink-0 shadow-sm">
                      <AvatarImage src={emp.photoFileId ? `/api/files/${emp.photoFileId}` : ""} />
                      <AvatarFallback className="bg-slate-100 text-[#17686F] font-black text-xs uppercase rounded-xl">
                        {emp.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 justify-between">
                        <span className="text-[8px] font-black uppercase tracking-widest text-[#17686F] bg-[#17686F]/10 px-1.5 py-0.5 rounded">
                          {emp.employeeCode}
                        </span>
                        <img src={flagUrl} alt={emp.country} title={emp.country} className="h-3 w-4 rounded-[1px] shadow-sm object-cover" />
                      </div>
                      <h4 className="text-xs font-black uppercase tracking-tight text-slate-900 mt-1 truncate">
                        {emp.name} {emp.lastName || ""}
                      </h4>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider truncate mt-0.5">
                        {emp.department} • {emp.location.replace(" Branch Office","").replace(" Main Office","")}
                      </p>
                    </div>
                  </button>
                )
              })}

              {filteredEmployees.length === 0 && (
                <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed">
                  <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">No profiles found</span>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* ========================================================
            COLUMN 2: DETAILED WORKSPACE AREA (col-span-6)
            ======================================================== */}
        <div className="lg:col-span-6 space-y-6">
          {selectedEmployee ? (
            <Card className="rounded-[2.5rem] border-0 shadow-xl bg-white border border-slate-100 overflow-hidden">
              
              {/* Profile Top Cockpit Header */}
              <div className="p-8 border-b border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center gap-5 relative">
                <Avatar className="h-20 w-20 rounded-[2rem] shadow-md border-2 border-white">
                  <AvatarImage src={selectedEmployee.photoFileId ? `/api/files/${selectedEmployee.photoFileId}` : ""} />
                  <AvatarFallback className="bg-slate-100 text-[#17686F] text-2xl font-black uppercase rounded-[2rem]">
                    {selectedEmployee.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                  </AvatarFallback>
                </Avatar>

                <div className="text-center sm:text-left flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <span className="text-[9px] font-black uppercase tracking-widest text-[#17686F] bg-[#17686F]/10 px-2 py-0.5 rounded-md">
                      {selectedEmployee.employeeCode}
                    </span>
                    <Badge variant="outline" className="text-[9px] font-black uppercase tracking-wider bg-slate-100 border-slate-200">
                      {selectedEmployee.company}
                    </Badge>
                    <Badge variant="outline" className="text-[9px] font-black uppercase tracking-wider bg-indigo-50 border-indigo-100 text-indigo-700">
                      {selectedEmployee.location}
                    </Badge>
                  </div>
                  <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tight mt-2 flex items-center justify-center sm:justify-start gap-2">
                    {selectedEmployee.name} {selectedEmployee.lastName || ""}
                    <img src={getFlagUrl(selectedEmployee.country || "")} alt={selectedEmployee.country} className="h-4 w-5 rounded-[2px] shadow-sm object-cover" />
                  </h2>
                  <p className="text-slate-400 text-xs font-black uppercase tracking-widest mt-1">
                    {selectedEmployee.department} • {selectedEmployee.gender}
                  </p>
                </div>

                {/* Edit / Delete Buttons */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleEditClick(selectedEmployee)} className="rounded-xl font-bold uppercase text-[10px] tracking-wider border-slate-200 hover:bg-slate-50 gap-1.5 h-10 px-4">
                    <PenTool className="h-3.5 w-3.5" /> Edit Profile
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(selectedEmployee.id)} className="rounded-xl h-10 w-10 text-slate-400 hover:text-red-600 hover:bg-red-50">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {/* Workspace Navigation Tabs */}
              <div className="flex border-b border-slate-100 px-8 bg-white gap-8 pt-4 shrink-0 overflow-x-auto scrollbar-none">
                {(["general", "contact", "safety", "car", "tech"] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`pb-4 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all whitespace-nowrap ${
                      activeTab === tab 
                        ? "border-[#17686F] text-[#17686F]" 
                        : "border-transparent text-slate-400 hover:text-slate-600"
                    }`}
                  >
                    {tab === "general" ? "List of Employees (JSF-HR-INF)" 
                     : tab === "contact" ? "Contact Details" 
                     : tab === "safety" ? "Safety & Additional Details" 
                     : tab === "car" ? "Car Details" 
                     : "Tech Details"}
                  </button>
                ))}
              </div>

              {/* Tab Workspace Contents */}
              <div className="p-8">
                
                {/* 🗃️ TAB 1: GENERAL INFO (List of Employees) */}
                {activeTab === "general" && (
                  <div className="space-y-6 animate-in fade-in-50 duration-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      
                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Gender</span>
                        <span className="font-bold text-[#1D3534]">{selectedEmployee.gender || "—"}</span>
                      </div>
                      
                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Date of Birth</span>
                        <span className="font-bold text-[#1D3534]">{formatDateDisplay(selectedEmployee.birthDate)}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Nationality / Origin</span>
                        <span className="font-bold text-[#1D3534] flex items-center gap-1.5">
                          {selectedEmployee.country && (
                            <img src={getFlagUrl(selectedEmployee.country)} className="h-3 w-4 rounded-[1px] object-cover" />
                          )}
                          {selectedEmployee.country || "—"}
                        </span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Company Entity</span>
                        <span className="font-bold text-[#1D3534]">{selectedEmployee.company || "—"}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Branch / Location</span>
                        <span className="font-bold text-[#1D3534]">{selectedEmployee.location || "—"}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Business Unit (BU) / Department</span>
                        <span className="font-bold text-[#1D3534]">{selectedEmployee.department || "—"}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 col-span-full">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Passport Number</span>
                        <span className="font-bold text-[#1D3534] font-mono">{selectedEmployee.passportId || "—"}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Passport Issue Date</span>
                        <span className="font-bold text-[#1D3534]">{formatDateDisplay(selectedEmployee.passportIssueDate)}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Passport Expiry Date</span>
                        <span className="font-bold text-[#1D3534]">{formatDateDisplay(selectedEmployee.passportExpiryDate)}</span>
                      </div>

                    </div>
                  </div>
                )}

                {/* 🗃️ TAB 2: CONTACT DETAILS */}
                {activeTab === "contact" && (
                  <div className="space-y-6 animate-in fade-in-50 duration-200">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      
                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Email Address</span>
                        <span className="font-bold text-[#1D3534] text-sm">{selectedEmployee.personalEmail || "—"}</span>
                      </div>
                      
                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Phone Number</span>
                        <span className="font-bold text-[#1D3534] text-sm">{selectedEmployee.personalPhone || "—"}</span>
                      </div>

                      <div className="bg-slate-50/50 p-4 rounded-2xl border border-slate-100 col-span-full">
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-1">Residential Address</span>
                        <span className="font-bold text-[#1D3534] leading-relaxed block">{selectedEmployee.address || "—"}</span>
                      </div>

                    </div>
                  </div>
                )}

                {/* 🗃️ TAB 3: SAFETY & ADDITIONAL DETAILS */}
                {activeTab === "safety" && (
                  <div className="space-y-8 animate-in fade-in-50 duration-200">
                    
                    {/* Compliance ID & Labour Lockers */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      
                      {/* Emirates ID Locker */}
                      <div className="border border-slate-100 rounded-2xl p-5 bg-white shadow-sm flex flex-col justify-between min-h-[160px]">
                        <div>
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Emirates ID (EID)</span>
                            {(() => {
                              const stat = getComplianceStatus(selectedEmployee.eidExpiryDate)
                              return <Badge className={`text-[7px] px-1.5 py-0.2 uppercase rounded ${stat.color}`} variant="outline">{stat.label}</Badge>
                            })()}
                          </div>
                          <p className="text-xs font-black text-slate-900 mt-2 font-mono">{selectedEmployee.eid}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                            Expiry: {formatDateDisplay(selectedEmployee.eidExpiryDate)}
                          </p>
                        </div>
                        {selectedEmployee.eidFileId && (
                          <a href={`/api/files/${selectedEmployee.eidFileId}`} target="_blank" rel="noreferrer" className="w-full mt-4">
                            <Button variant="outline" className="w-full text-[9px] uppercase font-black tracking-widest gap-1.5 h-9 border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl">
                              <Paperclip className="h-3.5 w-3.5" /> View EID Copy
                            </Button>
                          </a>
                        )}
                      </div>

                      {/* Labour Card Locker */}
                      <div className="border border-slate-100 rounded-2xl p-5 bg-white shadow-sm flex flex-col justify-between min-h-[160px]">
                        <div>
                          <div className="flex justify-between items-start gap-1">
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Labour Card</span>
                            {(() => {
                              const stat = getComplianceStatus(selectedEmployee.contractExpiryDate)
                              return <Badge className={`text-[7px] px-1.5 py-0.2 uppercase rounded ${stat.color}`} variant="outline">{stat.label}</Badge>
                            })()}
                          </div>
                          <p className="text-xs font-black text-slate-900 mt-2 font-mono">{selectedEmployee.labourCardId || "NOT REGISTERED"}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                            Expiry: {formatDateDisplay(selectedEmployee.labourCardExpiryDate)}
                          </p>
                        </div>
                        {selectedEmployee.contractFileId && (
                          <a href={`/api/files/${selectedEmployee.contractFileId}`} target="_blank" rel="noreferrer" className="w-full mt-4">
                            <Button variant="outline" className="w-full text-[9px] uppercase font-black tracking-widest gap-1.5 h-9 border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl">
                              <FileText className="h-3.5 w-3.5" /> View Contract
                            </Button>
                          </a>
                        )}
                      </div>

                      {/* Financial Compensation Breakdown */}
                      <div className="border border-slate-100 rounded-2xl p-5 bg-white shadow-sm flex flex-col justify-between min-h-[160px]">
                        <div>
                          <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-2">Compensation Overview</span>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex justify-between font-semibold">
                              <span className="text-slate-400">Base Salary:</span>
                              <span className="text-slate-800 font-bold">AED {selectedEmployee.salary.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between font-semibold">
                              <span className="text-slate-400">Insurance Overhead:</span>
                              <span className="text-slate-800 font-bold">AED {selectedEmployee.insuranceCost.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between font-semibold border-t pt-1.5 text-[#17686F]">
                              <span className="font-black">Gross Pay:</span>
                              <span className="font-black">AED {mockTotalEarnings(selectedEmployee.salary).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* UAE WPS File generator */}
                    <div className="bg-[#17686F]/5 border border-[#17686F]/10 rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4">
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-widest text-[#17686F] flex items-center gap-1.5">
                          <Building className="h-4 w-4" /> UAE WPS (Wage Protection System) Compliance
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium mt-1">
                          Generate banking-ready SIF salary files using the official corporate bank protocol format.
                        </p>
                      </div>
                      <Button onClick={handleDownloadSIF} className="rounded-xl bg-[#17686F] hover:bg-[#125358] text-white uppercase text-[10px] tracking-wider h-11 px-6 shrink-0 gap-2 font-black shadow-md">
                        <Download className="h-4 w-4" /> Generate SIF File
                      </Button>
                    </div>

                    {/* Attendance balance overview */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                      <div className="bg-slate-50 p-4 rounded-2xl border">
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Leave Allowance</span>
                        <div className="text-xl font-black text-slate-900 mt-1">{selectedEmployee.leaveAllowance} Days</div>
                      </div>
                      <div className="bg-slate-50 p-4 rounded-2xl border">
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-400">Leaves Taken</span>
                        <div className="text-xl font-black text-slate-900 mt-1">
                          {selectedEmployee.leaveAllowance - selectedEmployee.leaveBalance} Days
                        </div>
                      </div>
                      <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-100">
                        <span className="text-[8px] font-black uppercase tracking-widest text-emerald-600">Available Balance</span>
                        <div className="text-xl font-black text-emerald-700 mt-1">{selectedEmployee.leaveBalance} Days</div>
                      </div>
                    </div>

                    {/* Leave requests list */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Historical Leave Requests</h3>
                      
                      <div className="space-y-3">
                        {selectedEmployee.leaveRequests && selectedEmployee.leaveRequests.length > 0 ? (
                          selectedEmployee.leaveRequests.map((req: any) => (
                            <div key={req.id} className="p-4 border rounded-2xl flex items-center justify-between gap-4 bg-white shadow-sm">
                              <div className="min-w-0">
                                <p className="text-xs font-black text-slate-900">
                                  {formatDateDisplay(req.startDate)} — {formatDateDisplay(req.endDate)}
                                </p>
                                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                                  Reason: {req.reason} • ({req.days} days)
                                </p>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                {req.signature && (
                                  <div className="border border-slate-100 rounded-lg p-1 bg-slate-50" title="Online digital signature">
                                    <img src={req.signature} alt="Sign" className="h-6 w-auto mix-blend-multiply" />
                                  </div>
                                )}
                                <Badge className={`rounded-xl px-2.5 py-0.5 font-black uppercase text-[8px] tracking-wider ${
                                  req.status === "APPROVED" 
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                                    : req.status === "REJECTED"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`} variant="outline">
                                  {req.status}
                                </Badge>

                                {req.status === "PENDING" && (
                                  <div className="flex gap-1.5">
                                    <Button onClick={() => handleApproveLeave(req.id)} size="sm" className="h-7 w-7 p-0 bg-emerald-600 rounded-lg text-white">
                                      <Check className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button onClick={() => handleRejectLeave(req.id)} size="sm" className="h-7 w-7 p-0 bg-rose-600 rounded-lg text-white">
                                      <X className="h-3.5 w-3.5" />
                                    </Button>
                                  </div>
                                )}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="text-center py-6 border border-dashed rounded-2xl bg-slate-50">
                            <Calendar className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">No leave records registered</span>
                          </div>
                        )}
                      </div>

                      {/* Paperless online signature leave request drawer */}
                      <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-4">
                        <h4 className="text-xs font-black uppercase tracking-widest text-slate-700 flex items-center gap-1.5">
                          <PenTool className="h-4 w-4 text-[#17686F]" /> File Annual / Sick Leave Request
                        </h4>
                        <form onSubmit={handleLeaveSubmit} className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-1">
                              <Label className="text-[10px] font-bold">Start Date</Label>
                              <Input type="date" value={leaveForm.startDate} onChange={e => setLeaveForm(p => ({ ...p, startDate: e.target.value }))} required className="h-10 bg-white" />
                            </div>
                            <div className="space-y-1">
                              <Label className="text-[10px] font-bold">End Date</Label>
                              <Input type="date" value={leaveForm.endDate} onChange={e => setLeaveForm(p => ({ ...p, endDate: e.target.value }))} required className="h-10 bg-white" />
                            </div>
                          </div>

                          {leaveForm.startDate && leaveForm.endDate && (
                            <div className="p-2.5 bg-[#17686F]/5 border border-[#17686F]/10 rounded-xl text-center">
                              <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">
                                Calculated Duration: {calculateLeaveDays(leaveForm.startDate, leaveForm.endDate)} Days
                              </span>
                            </div>
                          )}

                          <div className="space-y-1">
                            <Label className="text-[10px] font-bold">Reason</Label>
                            <Input value={leaveForm.reason} onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))} placeholder="Vacation to home country, emergency leaves, etc." required className="h-10 bg-white" />
                          </div>

                          <div className="space-y-2">
                            <Label className="text-[10px] font-bold">Digital Sign-off</Label>
                            <SignaturePad 
                              value={leaveForm.signature}
                              onChange={sig => setLeaveForm(p => ({ ...p, signature: sig }))}
                            />
                          </div>

                          <Button type="submit" className="w-full bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-12 rounded-xl">
                            Sign-off & Submit Leave Request
                          </Button>
                        </form>
                      </div>
                    </div>

                  </div>
                )}

                {/* 🗃️ TAB 4: CAR DETAILS */}
                {activeTab === "car" && (
                  <div className="space-y-6 animate-in fade-in-50 duration-200">
                    <div className="flex justify-between items-center border-b pb-4">
                      <div>
                        <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F]">Assigned Vehicles & Overhead</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Car leases, fuel, or vehicle allowances registered under this employee</p>
                      </div>
                    </div>

                    {/* Asset list */}
                    <div className="space-y-4">
                      {(() => {
                        const cars = selectedEmployee.addons?.filter((a: any) => 
                          a.type.toLowerCase().includes("car") || 
                          a.type.toLowerCase().includes("vehicle") || 
                          a.type.toLowerCase().includes("van") || 
                          a.type.toLowerCase().includes("truck")
                        ) || []
                        
                        if (cars.length === 0) {
                          return (
                            <div className="text-center py-12 border border-dashed rounded-3xl bg-slate-50">
                              <Car className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">No corporate vehicles assigned</span>
                            </div>
                          )
                        }

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {cars.map((car: any) => (
                              <div key={car.id} className="p-5 border border-slate-100 rounded-3xl bg-white shadow-sm flex justify-between items-center group">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <div className="h-8 w-8 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
                                      <Car className="h-4 w-4" />
                                    </div>
                                    <span className="text-xs font-black uppercase tracking-tight text-slate-800">{car.type}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 font-medium">{car.details || "No details provided"}</p>
                                  <p className="text-[10px] text-indigo-600 font-black uppercase tracking-wider">AED {car.cost.toLocaleString()}/mo</p>
                                </div>
                                <Button 
                                  onClick={() => handleRemoveAddonInline(car.id)} 
                                  variant="ghost" 
                                  size="icon" 
                                  className="text-red-500 hover:bg-red-50 h-9 w-9 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="h-4.5 w-4.5 animate-in" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )
                      })()}
                    </div>

                    {/* Quick Add Form */}
                    <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-[#17686F] flex items-center gap-1.5">
                        <Plus className="h-4 w-4" /> Assign New Corporate Car / Overhead Allowance
                      </h4>
                      <form onSubmit={async (e) => {
                        e.preventDefault()
                        const form = e.currentTarget
                        const type = (form.elements.namedItem("carType") as HTMLInputElement).value
                        const cost = parseFloat((form.elements.namedItem("carCost") as HTMLInputElement).value) || 0
                        const details = (form.elements.namedItem("carDetails") as HTMLInputElement).value
                        await handleAddAddonInline(type, cost, details)
                        form.reset()
                      }} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold">Vehicle Model / Type</Label>
                          <Input name="carType" placeholder="Toyota Hilux, Car Allowance, etc." required className="h-10 bg-white" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold">Monthly Cost (AED)</Label>
                          <Input name="carCost" type="number" placeholder="1500" required className="h-10 bg-white" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold">Plate No / Remarks</Label>
                          <Input name="carDetails" placeholder="Dubai Plate A-12345" className="h-10 bg-white" />
                        </div>
                        <Button type="submit" disabled={actionLoading === "addon-inline"} className="col-span-full bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-11 rounded-xl">
                          {actionLoading === "addon-inline" ? "Assigning..." : "Assign Vehicle"}
                        </Button>
                      </form>
                    </div>

                  </div>
                )}

                {/* 🗃️ TAB 5: TECH DETAILS */}
                {activeTab === "tech" && (
                  <div className="space-y-6 animate-in fade-in-50 duration-200">
                    <div className="flex justify-between items-center border-b pb-4">
                      <div>
                        <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F]">Assigned IT Equipment & Tech Packages</h3>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-1">Laptops, mobile phones, CAD software licenses, or SIM package costs</p>
                      </div>
                    </div>

                    {/* Tech assets list */}
                    <div className="space-y-4">
                      {(() => {
                        const tech = selectedEmployee.addons?.filter((a: any) => 
                          !a.type.toLowerCase().includes("car") && 
                          !a.type.toLowerCase().includes("vehicle") && 
                          !a.type.toLowerCase().includes("van") && 
                          !a.type.toLowerCase().includes("truck")
                        ) || []
                        
                        if (tech.length === 0) {
                          return (
                            <div className="text-center py-12 border border-dashed rounded-3xl bg-slate-50">
                              <Laptop className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">No corporate tech/IT assets assigned</span>
                            </div>
                          )
                        }

                        return (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {tech.map((t: any) => (
                              <div key={t.id} className="p-5 border border-slate-100 rounded-3xl bg-white shadow-sm flex justify-between items-center group">
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2">
                                    <div className="h-8 w-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                                      {t.type.toLowerCase().includes("phone") || t.type.toLowerCase().includes("sim") ? (
                                        <Phone className="h-4 w-4" />
                                      ) : (
                                        <Laptop className="h-4 w-4" />
                                      )}
                                    </div>
                                    <span className="text-xs font-black uppercase tracking-tight text-slate-800">{t.type}</span>
                                  </div>
                                  <p className="text-[11px] text-slate-500 font-medium">{t.details || "No details provided"}</p>
                                  <p className="text-[10px] text-[#17686F] font-black uppercase tracking-wider">AED {t.cost.toLocaleString()}/mo</p>
                                </div>
                                <Button 
                                  onClick={() => handleRemoveAddonInline(t.id)} 
                                  variant="ghost" 
                                  size="icon" 
                                  className="text-red-500 hover:bg-red-50 h-9 w-9 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <Trash2 className="h-4.5 w-4.5 animate-in" />
                                </Button>
                              </div>
                            ))}
                          </div>
                        )
                      })()}
                    </div>

                    {/* Quick Add Form */}
                    <div className="bg-slate-50 p-6 rounded-[2rem] border border-slate-100 space-y-4">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-[#17686F] flex items-center gap-1.5">
                        <Plus className="h-4 w-4" /> Assign New Tech Asset / Phone Package
                      </h4>
                      <form onSubmit={async (e) => {
                        e.preventDefault()
                        const form = e.currentTarget
                        const type = (form.elements.namedItem("techType") as HTMLInputElement).value
                        const cost = parseFloat((form.elements.namedItem("techCost") as HTMLInputElement).value) || 0
                        const details = (form.elements.namedItem("techDetails") as HTMLInputElement).value
                        await handleAddAddonInline(type, cost, details)
                        form.reset()
                      }} className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold">Asset Type / Package</Label>
                          <Input name="techType" placeholder="MacBook Pro, CAD License, SIM Plan" required className="h-10 bg-white" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold">Monthly Cost (AED)</Label>
                          <Input name="techCost" type="number" placeholder="200" required className="h-10 bg-white" />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-bold">Serial No / Details</Label>
                          <Input name="techDetails" placeholder="S/N: C02XX88XX, Plan: 5GB + 200 Mins" className="h-10 bg-white" />
                        </div>
                        <Button type="submit" disabled={actionLoading === "addon-inline"} className="col-span-full bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-11 rounded-xl">
                          {actionLoading === "addon-inline" ? "Assigning..." : "Assign Tech Asset"}
                        </Button>
                      </form>
                    </div>

                  </div>
                )}

              </div>
            </Card>
          ) : (
            <Card className="rounded-[2.5rem] border-0 shadow-xl bg-white border border-slate-100 p-16 text-center">
              <Users className="h-12 w-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-base font-black uppercase tracking-widest text-slate-700">Select employee profile</h3>
              <p className="text-slate-400 text-xs mt-1">Pick a profile from the directory registry deck to display details.</p>
            </Card>
          )}
        </div>

        {/* ========================================================
            COLUMN 3: TIMELINE REMINDERS & CONNECTED ASSETS (col-span-3)
            ======================================================== */}
        <div className="lg:col-span-3 space-y-6">
          
          {/* Active Expiring Compliance Timelines */}
          <Card className="rounded-[2rem] border-0 shadow-xl bg-white border border-slate-100 p-6 space-y-4">
            <h2 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2 flex items-center justify-between">
              <span>Compliance Timeline</span>
              <Clock className="h-4 w-4 text-[#17686F]" />
            </h2>

            {/* Timelines Feed */}
            <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
              {selectedEmployee && selectedEmployee.reminders && selectedEmployee.reminders.length > 0 ? (
                selectedEmployee.reminders.map((rem: any) => (
                  <div key={rem.id} className="flex gap-3 text-xs items-start">
                    <button 
                      onClick={() => handleToggleReminder(rem.id, rem.completed)} 
                      className={`mt-0.5 shrink-0 transition-colors ${rem.completed ? "text-emerald-500" : "text-slate-300 hover:text-slate-400"}`}
                    >
                      {rem.completed ? <CheckSquare className="h-4.5 w-4.5" /> : <Square className="h-4.5 w-4.5" />}
                    </button>
                    
                    <div className="flex-1 min-w-0">
                      <p className={`font-black uppercase tracking-tight text-slate-900 ${rem.completed ? "line-through text-slate-400" : ""}`}>
                        {rem.text}
                      </p>
                      <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                        Due: {formatDateDisplay(rem.date)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-6 bg-slate-50 rounded-2xl border border-dashed">
                  <Clock className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">No compliance reminders</span>
                </div>
              )}
            </div>

            {/* Quick reminder scheduler */}
            {selectedEmployee && (
              <form onSubmit={handleAddReminder} className="border-t pt-4 space-y-3">
                <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block">
                  Quick compliance trigger scheduler
                </span>
                <Input
                  value={customReminderText}
                  onChange={e => setCustomReminderText(e.target.value)}
                  placeholder="e.g. Visa medical details check"
                  className="h-10 rounded-xl bg-slate-50 border-0 text-xs"
                  required
                />
                <Input
                  type="date"
                  value={customReminderDate}
                  onChange={e => setCustomReminderDate(e.target.value)}
                  className="h-10 rounded-xl bg-slate-50 border-0 text-xs"
                  required
                />
                <Button type="submit" className="w-full bg-[#17686F] hover:bg-[#125358] text-white uppercase text-[9px] tracking-wider h-10 rounded-xl">
                  Schedule Trigger
                </Button>
              </form>
            )}
          </Card>

          {/* Connected Asset Oversight */}
          <Card className="rounded-[2rem] border-0 shadow-xl bg-white border border-slate-100 p-6 space-y-4">
            <h2 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2 flex items-center justify-between">
              <span>Connected Resources</span>
              <Layers className="h-4 w-4 text-[#17686F]" />
            </h2>

            <div className="space-y-3">
              {selectedEmployee && selectedEmployee.addons && selectedEmployee.addons.length > 0 ? (
                selectedEmployee.addons.map((a: any) => {
                  let Icon = Laptop
                  if (a.type.toLowerCase().includes("car") || a.type.toLowerCase().includes("vehicle")) Icon = Car
                  if (a.type.toLowerCase().includes("phone") || a.type.toLowerCase().includes("sim") || a.type.toLowerCase().includes("mobile")) Icon = Phone
                  
                  return (
                    <div key={a.id} className="p-3 border rounded-xl bg-slate-50/50 flex items-center gap-3">
                      <span className="h-8 w-8 rounded-lg bg-white border flex items-center justify-center text-slate-500">
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs font-black uppercase tracking-tight text-slate-800 truncate">{a.type}</h4>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5 truncate">{a.details || "Assigned Resource"}</p>
                      </div>
                      <span className="text-[10px] font-black text-indigo-600 shrink-0 uppercase tracking-widest">
                        AED {a.cost}/mo
                      </span>
                    </div>
                  )
                })
              ) : (
                <div className="text-center py-6 bg-slate-50 rounded-2xl border border-dashed">
                  <Laptop className="h-6 w-6 text-slate-300 mx-auto mb-2" />
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block">No resources assigned</span>
                </div>
              )}
            </div>
          </Card>

        </div>

      </div>

    </div>
  )
}
