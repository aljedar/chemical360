"use client"

import React, { useState, useRef } from "react"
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
  Layers
} from "lucide-react"
import { toast } from "sonner"
import { uploadFile } from "@/app/actions/upload"
import { 
  createEmployee, 
  updateEmployee, 
  deleteEmployee, 
  submitLeaveRequest, 
  approveLeaveRequest, 
  rejectLeaveRequest 
} from "@/app/actions/hr"
import { SignaturePad } from "@/components/ui/signature-pad"
import { PageHeader } from "@/components/layout/page-header"

interface HRDashboardProps {
  initialEmployees: any[]
}

export default function HRDashboard({ initialEmployees }: HRDashboardProps) {
  const [employees, setEmployees] = useState(initialEmployees)
  const [activeTab, setActiveTab] = useState<"directory" | "leaves">("directory")
  const [searchQuery, setSearchQuery] = useState("")
  
  // Modals state
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false)
  const [isLeaveRequestOpen, setIsLeaveRequestOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any | null>(null)

  // Uploading states
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isUploadingEid, setIsUploadingEid] = useState(false)
  const [isUploadingContract, setIsUploadingContract] = useState(false)

  // Leave approval loading states
  const [actionLoading, setActionLoading] = useState<string | null>(null)

  // Form states - Employee
  const [empForm, setEmpForm] = useState({
    name: "",
    personalPhone: "",
    personalEmail: "",
    address: "",
    department: "Administrative" as any,
    photoFileId: "" as string | null,
    eid: "",
    eidFileId: "" as string | null,
    contractFileId: "" as string | null,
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

  const resetEmpForm = () => {
    setEmpForm({
      name: "",
      personalPhone: "",
      personalEmail: "",
      address: "",
      department: "Administrative",
      photoFileId: "",
      eid: "",
      eidFileId: "",
      contractFileId: "",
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
      employeeId: "",
      startDate: "",
      endDate: "",
      reason: "",
      signature: null
    })
  }

  // Handle Dynamic Addons inside employee creation
  const addAddon = () => {
    if (!addonTemp.type) {
      toast.error("Please specify addon name/type")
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

  // Handle generic file upload to DB storage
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
      // Extract file id from returning URL `/api/files/{id}`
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

  // Save/Update Employee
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
        // Refresh local view
        window.location.reload()
      } else {
        toast.error(res.message || "Failed to save employee profile.")
      }
    } catch (err: any) {
      console.error(err)
      toast.error("An unexpected error occurred.")
    }
  }

  const handleEditClick = (employee: any) => {
    setEditingEmployee(employee)
    setEmpForm({
      name: employee.name,
      personalPhone: employee.personalPhone,
      personalEmail: employee.personalEmail,
      address: employee.address,
      department: employee.department,
      photoFileId: employee.photoFileId,
      eid: employee.eid,
      eidFileId: employee.eidFileId,
      contractFileId: employee.contractFileId,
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
        setIsLeaveRequestOpen(false)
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

  // Filter employees
  const filteredEmployees = employees.filter(emp => {
    const q = searchQuery.toLowerCase()
    return (
      emp.name.toLowerCase().includes(q) ||
      emp.employeeCode.toLowerCase().includes(q) ||
      emp.department.toLowerCase().includes(q) ||
      emp.eid.includes(q)
    )
  })

  // Extract all leave requests across employees
  const allLeaveRequests = employees.flatMap(emp => 
    emp.leaveRequests.map((req: any) => ({
      ...req,
      employeeName: emp.name,
      employeeCode: emp.employeeCode,
      photoFileId: emp.photoFileId,
      department: emp.department
    }))
  ).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

  return (
    <div className="space-y-8 py-6 max-w-7xl mx-auto">
      <PageHeader
        title="Human Resources"
        tagline="Human Resources"
        description="Manage corporate employee profiles, dynamic asset cost overheads, Emirates ID listings, and digital leave settlements."
        icon={Users}
      >
        <Dialog open={isAddEmployeeOpen} onOpenChange={(open) => {
          setIsAddEmployeeOpen(open)
          if (!open) resetEmpForm()
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-2xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest gap-2 h-14 px-8 shadow-xl shadow-[#17686F]/20 animate-fade-in">
              <Plus className="h-4 w-4" /> Add Employee
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
            <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative overflow-hidden">
               {/* DECORATIVE ELEMENTS */}
               <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
               <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
               
               <div className="relative z-10">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                       <Users className="h-6 w-6 text-emerald-400" />
                    </div>
                    <div>
                       <h2 className="text-2xl font-black tracking-tight">{editingEmployee ? "Edit Employee Profile" : "Register Employee Profile"}</h2>
                       <p className="text-white/60 text-sm font-medium">Lifecycle & Corporate Talent Registry</p>
                    </div>
                 </div>
               </div>
            </div>

            <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">
              <form onSubmit={handleSaveEmployee} className="space-y-6">
                {/* Visual grid splits */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Basic Details */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Personal Information</h3>
                    <div className="space-y-2">
                      <Label htmlFor="name">Full Name</Label>
                      <Input 
                        id="name" 
                        value={empForm.name} 
                        onChange={e => setEmpForm(p => ({ ...p, name: e.target.value }))}
                        placeholder="John Doe" 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Personal Phone</Label>
                      <Input 
                        id="phone" 
                        value={empForm.personalPhone} 
                        onChange={e => setEmpForm(p => ({ ...p, personalPhone: e.target.value }))}
                        placeholder="+971 50 123 4567" 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Personal Email</Label>
                      <Input 
                        id="email" 
                        type="email"
                        value={empForm.personalEmail} 
                        onChange={e => setEmpForm(p => ({ ...p, personalEmail: e.target.value }))}
                        placeholder="johndoe@email.com" 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Residential Address</Label>
                      <Textarea 
                        id="address" 
                        value={empForm.address} 
                        onChange={e => setEmpForm(p => ({ ...p, address: e.target.value }))}
                        placeholder="Apartment, Street, City, Dubai" 
                        required 
                      />
                    </div>
                  </div>

                  {/* Employment Details */}
                  <div className="space-y-4">
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Employment & Financials</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="dept">Department</Label>
                        <Select 
                          value={empForm.department} 
                          onValueChange={(val: any) => setEmpForm(p => ({ ...p, department: val }))}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Department" />
                          </SelectTrigger>
                          <SelectContent>
                            {["Administrative", "Quality", "Fabrication", "Management", "Engineering"].map(d => (
                              <SelectItem key={d} value={d}>{d}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="salary">Monthly Base Salary (AED)</Label>
                        <Input 
                          id="salary" 
                          type="number" 
                          value={empForm.salary || ""}
                          onChange={e => setEmpForm(p => ({ ...p, salary: parseFloat(e.target.value) || 0 }))}
                          placeholder="5000" 
                          required 
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="insuranceCost">Insurance Overhead (AED/mo)</Label>
                        <Input 
                          id="insuranceCost" 
                          type="number" 
                          value={empForm.insuranceCost || ""}
                          onChange={e => setEmpForm(p => ({ ...p, insuranceCost: parseFloat(e.target.value) || 0 }))}
                          placeholder="250" 
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="leaveAllowance">Yearly Leave (Days)</Label>
                        <Input 
                          id="leaveAllowance" 
                          type="number" 
                          value={empForm.leaveAllowance}
                          onChange={e => setEmpForm(p => ({ ...p, leaveAllowance: parseInt(e.target.value) || 30 }))}
                          placeholder="30" 
                          required 
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="insuranceDetails">Insurance Details / Card No</Label>
                      <Input 
                        id="insuranceDetails" 
                        value={empForm.insuranceDetails} 
                        onChange={e => setEmpForm(p => ({ ...p, insuranceDetails: e.target.value }))}
                        placeholder="AXA Premium - ID #908234" 
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="eid">Emirates ID (EID) Number</Label>
                      <Input 
                        id="eid" 
                        value={empForm.eid} 
                        onChange={e => setEmpForm(p => ({ ...p, eid: e.target.value }))}
                        placeholder="784-1995-1234567-1" 
                        required 
                      />
                    </div>
                  </div>
                </div>

                {/* Upload Section */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Uploaded Nodes (Database Storage)</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Photo upload */}
                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[140px]">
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
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-4 rounded-xl border flex flex-col items-center gap-1 transition-all">
                          <Upload className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {isUploadingPhoto ? "Uploading..." : "Upload Photo"}
                          </span>
                          <input type="file" accept="image/*" onChange={e => handleFileUpload(e, "photo")} className="hidden" />
                        </label>
                      )}
                    </div>

                    {/* Emirates ID document upload */}
                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[140px]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Emirates ID Document</span>
                      {empForm.eidFileId ? (
                        <div className="flex items-center justify-center gap-2 bg-slate-50 p-2 rounded-xl border">
                          <FileText className="h-5 w-5 text-indigo-600" />
                          <span className="text-[10px] font-bold text-emerald-600 uppercase">EID PDF Linked</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-4 rounded-xl border flex flex-col items-center gap-1 transition-all">
                          <Upload className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {isUploadingEid ? "Uploading..." : "Upload EID Document"}
                          </span>
                          <input type="file" accept="application/pdf,image/*" onChange={e => handleFileUpload(e, "eid")} className="hidden" />
                        </label>
                      )}
                    </div>

                    {/* Employment Contract document upload */}
                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[140px]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Employment Contract</span>
                      {empForm.contractFileId ? (
                        <div className="flex items-center justify-center gap-2 bg-slate-50 p-2 rounded-xl border">
                          <FileText className="h-5 w-5 text-amber-600" />
                          <span className="text-[10px] font-bold text-emerald-600 uppercase">Contract Linked</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-4 rounded-xl border flex flex-col items-center gap-1 transition-all">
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

                {/* Hardware & Resource Addons builder */}
                <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Hardware & Resource Add-ons</h3>
                  <div className="grid grid-cols-3 gap-4 items-end bg-slate-50 p-6 rounded-2xl border border-slate-100">
                    <div className="space-y-2">
                      <Label htmlFor="addonType">Add-on Name/Type</Label>
                      <Input 
                        id="addonType" 
                        value={addonTemp.type}
                        onChange={e => setAddonTemp(p => ({ ...p, type: e.target.value }))}
                        placeholder="e.g. Phone Package, PC, Car" 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="addonCost">Monthly Overhead Cost (AED)</Label>
                      <Input 
                        id="addonCost" 
                        type="number"
                        value={addonTemp.cost || ""}
                        onChange={e => setAddonTemp(p => ({ ...p, cost: parseFloat(e.target.value) || 0 }))}
                        placeholder="150" 
                      />
                    </div>
                    <Button 
                      type="button" 
                      onClick={addAddon} 
                      className="rounded-xl bg-slate-900 text-white uppercase text-[10px] tracking-wider h-11"
                    >
                      Connect Resource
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
                          <Button 
                            type="button" 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => removeAddon(idx)} 
                            className="text-red-500 hover:bg-red-50 h-8 w-8 rounded-lg"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-6 border-t">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => { setIsAddEmployeeOpen(false); resetEmpForm(); }} 
                    className="rounded-xl h-12 uppercase text-xs tracking-wider"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="rounded-xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-12 px-8"
                  >
                    {editingEmployee ? "Update Profile" : "Register Employee"}
                  </Button>
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isLeaveRequestOpen} onOpenChange={(open) => {
          setIsLeaveRequestOpen(open)
          if (!open) resetLeaveForm()
        }}>
          <DialogTrigger asChild>
            <Button className="rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-black uppercase text-xs tracking-widest gap-2 h-14 px-8 shadow-xl shadow-slate-900/10 animate-fade-in">
              <PenTool className="h-4 w-4" /> Register Leave
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0">
            <div className="bg-gradient-to-br from-slate-900 to-[#1e1b4b] p-8 text-white relative overflow-hidden">
               {/* DECORATIVE ELEMENTS */}
               <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
               <div className="absolute bottom-0 left-0 w-48 h-48 bg-indigo-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
               
               <div className="relative z-10">
                 <div className="flex items-center gap-3 mb-2">
                    <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                       <PenTool className="h-6 w-6 text-indigo-400" />
                    </div>
                    <div>
                       <h2 className="text-2xl font-black tracking-tight">Register Leave</h2>
                       <p className="text-white/60 text-sm font-medium">Paperless Online Digital Sign-off</p>
                    </div>
                 </div>
               </div>
            </div>

            <div className="p-8 max-h-[70vh] overflow-y-auto scrollbar-hide">
              <form onSubmit={handleLeaveSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="leaveEmp">Select Employee</Label>
                  <Select 
                    value={leaveForm.employeeId} 
                    onValueChange={val => setLeaveForm(p => ({ ...p, employeeId: val }))}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select Employee profile" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map(emp => (
                        <SelectItem key={emp.id} value={emp.id}>
                          {emp.employeeCode} - {emp.name} ({emp.leaveBalance} days left)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="startDate">Start Date</Label>
                    <Input 
                      id="startDate" 
                      type="date"
                      value={leaveForm.startDate}
                      onChange={e => setLeaveForm(p => ({ ...p, startDate: e.target.value }))}
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="endDate">End Date</Label>
                    <Input 
                      id="endDate" 
                      type="date"
                      value={leaveForm.endDate}
                      onChange={e => setLeaveForm(p => ({ ...p, endDate: e.target.value }))}
                      required 
                    />
                  </div>
                </div>

                {leaveForm.startDate && leaveForm.endDate && (
                  <div className="p-3 bg-slate-50 rounded-xl text-center border border-slate-100">
                    <span className="text-xs font-black uppercase tracking-widest text-[#17686F]">
                      Duration: {calculateLeaveDays(leaveForm.startDate, leaveForm.endDate)} Days
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="reason">Reason for Leave</Label>
                  <Textarea 
                    id="reason"
                    value={leaveForm.reason}
                    onChange={e => setLeaveForm(p => ({ ...p, reason: e.target.value }))}
                    placeholder="e.g. Annual vacation, medical appointment, etc."
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Digital Sign-off (Paperless online signature)</Label>
                  <SignaturePad 
                    value={leaveForm.signature}
                    onChange={sig => setLeaveForm(p => ({ ...p, signature: sig }))}
                  />
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t">
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => { setIsLeaveRequestOpen(false); resetLeaveForm(); }} 
                    className="rounded-xl h-12 uppercase text-xs tracking-wider"
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="submit" 
                    className="rounded-xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-12 px-8"
                  >
                    Submit Signature & Request
                  </Button>
                </div>
              </form>
            </div>
          </DialogContent>
        </Dialog>
      </PageHeader>

      {/* Financial Overview Metrics Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="rounded-[2.5rem] border-0 shadow-lg shadow-slate-100/50 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Headcount</span>
            <Users className="h-4 w-4 text-[#17686F]" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">{employees.length}</div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide mt-1">Active corporate profiles</p>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-0 shadow-lg shadow-slate-100/50 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Base Salary Overhead</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">AED {calculateTotalSalary().toLocaleString()}</div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide mt-1">Base monthly payroll commitment</p>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-0 shadow-lg shadow-slate-100/50 bg-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Dynamic Asset Add-ons</span>
            <Layers className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-slate-900">AED {calculateTotalAddons().toLocaleString()}</div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wide mt-1">Phone package, laptop & car costs</p>
          </CardContent>
        </Card>

        <Card className="rounded-[2.5rem] border-0 shadow-lg shadow-slate-100/50 bg-[#17686F] text-white">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-200">Company Total Cost</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">AED {calculateTotalOverhead().toLocaleString()}</div>
            <p className="text-[10px] text-slate-200 font-bold uppercase tracking-wide mt-1">Comprehensive monthly labour cost</p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Controller */}
      <div className="flex border-b border-slate-100 gap-6">
        <button
          onClick={() => setActiveTab("directory")}
          className={`pb-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all ${
            activeTab === "directory" ? "border-[#17686F] text-[#17686F]" : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Talent Directory ({filteredEmployees.length})
        </button>
        <button
          onClick={() => setActiveTab("leaves")}
          className={`pb-4 text-xs font-black uppercase tracking-widest border-b-2 transition-all ${
            activeTab === "leaves" ? "border-[#17686F] text-[#17686F]" : "border-transparent text-slate-400 hover:text-slate-600"
          }`}
        >
          Leave Management ({allLeaveRequests.length})
        </button>
      </div>

      {/* Primary Dashboard Body */}
      {activeTab === "directory" ? (
        <div className="space-y-6">
          {/* Search bar */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <Input
              type="text"
              placeholder="Search by Employee name, ID code, Department, or Emirates ID..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-12 h-14 rounded-2xl bg-white border-0 shadow-sm shadow-slate-100"
            />
          </div>

          {/* Directory Cards list */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredEmployees.map(emp => {
              const addonSum = emp.addons?.reduce((sum: number, a: any) => sum + a.cost, 0) || 0
              const totalCost = emp.salary + emp.insuranceCost + addonSum

              return (
                <Card key={emp.id} className="rounded-[2.5rem] border-0 shadow-lg shadow-slate-100/50 bg-white hover:-translate-y-1 transition-all duration-300 overflow-hidden">
                  {/* Photo / Monogram Header block */}
                  <div className="p-8 border-b border-slate-50 flex items-center gap-4 relative">
                    <Avatar className="h-16 w-16 rounded-2xl shadow-md">
                      <AvatarImage src={emp.photoFileId ? `/api/files/${emp.photoFileId}` : ""} />
                      <AvatarFallback className="bg-slate-100 text-[#17686F] text-lg font-black uppercase rounded-2xl">
                        {emp.name.split(" ").map((n: string) => n[0]).join("").slice(0, 2)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <span className="text-[9px] font-black uppercase tracking-widest text-[#17686F] bg-[#17686F]/10 px-2 py-0.5 rounded-md">
                        {emp.employeeCode}
                      </span>
                      <h3 className="text-base font-black text-slate-900 uppercase tracking-tight mt-1">{emp.name}</h3>
                      <p className="text-slate-400 text-[10px] font-black uppercase tracking-wider mt-0.5">{emp.department}</p>
                    </div>

                    <div className="absolute top-8 right-8 flex gap-2">
                      <Button variant="ghost" size="icon" onClick={() => handleEditClick(emp)} className="h-8 w-8 text-slate-400 hover:text-slate-800 rounded-lg">
                        <PenTool className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(emp.id)} className="h-8 w-8 text-slate-400 hover:text-red-600 rounded-lg">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Core details */}
                  <CardContent className="p-8 space-y-6">
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">Emirates ID</span>
                        <span className="font-bold text-slate-700">{emp.eid}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">Leave Balance</span>
                        <span className="font-bold text-slate-700">{emp.leaveBalance} / {emp.leaveAllowance} Days</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 text-xs border-t pt-4">
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">Monthly Salary</span>
                        <span className="font-black text-slate-800">AED {emp.salary.toLocaleString()}</span>
                      </div>
                      <div>
                        <span className="text-[9px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">Dynamic Addons</span>
                        <span className="font-black text-indigo-600">AED {addonSum.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Total dynamic Labor Cost to Company */}
                    <div className="bg-slate-50 p-4 rounded-2xl flex items-center justify-between border border-slate-100">
                      <div>
                        <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 block mb-0.5">Total labor overhead</span>
                        <span className="text-xs font-black uppercase tracking-tight text-slate-900">Total Monthly Cost</span>
                      </div>
                      <span className="text-sm font-black text-[#17686F]">AED {totalCost.toLocaleString()}</span>
                    </div>

                    {/* Attachment Badges */}
                    <div className="flex gap-2 pt-2">
                      {emp.eidFileId && (
                        <a href={`/api/files/${emp.eidFileId}`} target="_blank" rel="noreferrer" className="flex-1">
                          <Button variant="outline" className="w-full text-[9px] uppercase font-black tracking-widest gap-1.5 h-10 border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl">
                            <Paperclip className="h-3.5 w-3.5" /> Emirates ID Doc
                          </Button>
                        </a>
                      )}
                      {emp.contractFileId && (
                        <a href={`/api/files/${emp.contractFileId}`} target="_blank" rel="noreferrer" className="flex-1">
                          <Button variant="outline" className="w-full text-[9px] uppercase font-black tracking-widest gap-1.5 h-10 border-slate-200 hover:bg-slate-50 text-slate-500 rounded-xl">
                            <FileText className="h-3.5 w-3.5" /> Contract PDF
                          </Button>
                        </a>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}

            {filteredEmployees.length === 0 && (
              <div className="col-span-full py-16 text-center border-2 border-dashed border-slate-200 rounded-[2.5rem] bg-white">
                <Users className="h-10 w-10 text-slate-300 mx-auto mb-4" />
                <h3 className="text-sm font-black uppercase tracking-widest text-slate-700">No active employees found</h3>
                <p className="text-slate-400 text-xs mt-1">Register a new profile to launch HR tracking.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Leave requests list */
        <div className="space-y-6 bg-white rounded-[3rem] p-8 border shadow-lg shadow-slate-100/50">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b text-[10px] font-black uppercase tracking-widest text-slate-400">
                  <th className="py-4">Employee</th>
                  <th className="py-4">Duration / Period</th>
                  <th className="py-4">Total Days</th>
                  <th className="py-4">Reason</th>
                  <th className="py-4">Signature</th>
                  <th className="py-4">Status</th>
                  <th className="py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {allLeaveRequests.map(req => {
                  const sDate = new Date(req.startDate).toLocaleDateString("en-AE", { dateStyle: "medium" })
                  const eDate = new Date(req.endDate).toLocaleDateString("en-AE", { dateStyle: "medium" })

                  return (
                    <tr key={req.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-5 font-bold flex items-center gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={req.photoFileId ? `/api/files/${req.photoFileId}` : ""} />
                          <AvatarFallback className="bg-slate-100 text-[#17686F] text-[10px] font-black">
                            {req.employeeName.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-slate-900 font-black uppercase tracking-tight">{req.employeeName}</p>
                          <p className="text-[9px] text-slate-400 uppercase font-black tracking-widest">{req.employeeCode} • {req.department}</p>
                        </div>
                      </td>
                      <td className="py-5 text-slate-500 font-semibold">{sDate} — {eDate}</td>
                      <td className="py-5 font-black text-slate-800">{req.days} Days</td>
                      <td className="py-5 text-slate-500 max-w-[200px] truncate">{req.reason}</td>
                      <td className="py-5">
                        {req.signature ? (
                          <div className="border rounded-lg p-1 bg-white inline-block shadow-sm">
                            <img src={req.signature} alt="Sign" className="h-6 w-auto mix-blend-multiply" />
                          </div>
                        ) : (
                          <span className="text-slate-400 italic">No signature</span>
                        )}
                      </td>
                      <td className="py-5">
                        <Badge className={`rounded-xl px-3 py-1 font-black uppercase text-[9px] tracking-wider ${
                          req.status === "APPROVED" 
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200" 
                            : req.status === "REJECTED"
                            ? "bg-red-50 text-red-700 border-red-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`} variant="outline">
                          {req.status}
                        </Badge>
                      </td>
                      <td className="py-5 text-right">
                        {req.status === "PENDING" && (
                          <div className="flex justify-end gap-2">
                            <Button
                              onClick={() => handleApproveLeave(req.id)}
                              disabled={actionLoading === req.id}
                              className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-9 w-9 p-0 flex items-center justify-center shadow-md shadow-emerald-600/10"
                            >
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button
                              onClick={() => handleRejectLeave(req.id)}
                              disabled={actionLoading === req.id}
                              className="bg-red-600 hover:bg-red-700 text-white rounded-xl h-9 w-9 p-0 flex items-center justify-center shadow-md shadow-red-600/10"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                })}

                {allLeaveRequests.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center py-16 text-slate-400">
                      <Calendar className="h-8 w-8 mx-auto text-slate-300 mb-3" />
                      <p className="font-bold text-sm uppercase tracking-widest text-slate-500">No leave requests filed</p>
                      <p className="text-xs text-slate-400 mt-1">Submit a leave request with a signature to verify online.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
