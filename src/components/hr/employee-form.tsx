"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Users, Upload, FileText, Trash2, ArrowLeft } from "lucide-react"
import { toast } from "sonner"
import { COUNTRIES, getFlagUrl } from "@/lib/countries"
import { uploadFile } from "@/app/actions/upload"
import { createEmployee, updateEmployee } from "@/app/actions/hr"



export default function EmployeeForm({ initialData }: { initialData?: any }) {
  const router = useRouter()
  
  const formatDateForInput = (d?: any) => {
    if (!d) return ""
    try {
      const dateObj = new Date(d)
      if (isNaN(dateObj.getTime())) return ""
      return dateObj.toISOString().split("T")[0]
    } catch {
      return ""
    }
  }

  const [empForm, setEmpForm] = useState({
    name: initialData?.name || "",
    lastName: initialData?.lastName || "",
    designation: initialData?.designation || "",
    joiningDate: formatDateForInput(initialData?.joiningDate),
    personalPhone: initialData?.personalPhone || "",
    personalEmail: initialData?.personalEmail || "",
    address: initialData?.address || "",
    department: initialData?.department || "Administrative",
    company: initialData?.company || "Al Jedar Trading LLC",
    contractNumber: initialData?.contractNumber || "",
    location: initialData?.location || "Dubai Main Office",
    gender: initialData?.gender || "Male",
    country: initialData?.country || "India",
    birthDate: formatDateForInput(initialData?.birthDate),
    photoFileId: initialData?.photoFileId || "",
    eid: initialData?.eid || "",
    eidFileId: initialData?.eidFileId || "",
    eidExpiryDate: formatDateForInput(initialData?.eidExpiryDate),
    contractFileId: initialData?.contractFileId || "",
    contractExpiryDate: formatDateForInput(initialData?.contractExpiryDate),
    insuranceFileId: initialData?.insuranceFileId || "",
    passportId: initialData?.passportId || "",
    passportIssueDate: formatDateForInput(initialData?.passportIssueDate),
    passportExpiryDate: formatDateForInput(initialData?.passportExpiryDate),
    visaNumber: initialData?.visaNumber || "",
    visaExpiryDate: formatDateForInput(initialData?.visaExpiryDate),
    labourCardId: initialData?.labourCardId || "",
    labourCardExpiryDate: formatDateForInput(initialData?.labourCardExpiryDate),
    salary: initialData?.salary || 0,
    insuranceCost: initialData?.insuranceCost || 0,
    insuranceDetails: initialData?.insuranceDetails || "",
    insuranceExpiryDate: formatDateForInput(initialData?.insuranceExpiryDate),
    leaveAllowance: initialData?.leaveAllowance || 30,
    leaveTaken: initialData?.leaveTaken || 0,
    ticketEntitlement: initialData?.ticketEntitlement || "None",
    ticketTaken: initialData?.ticketTaken || 0,
    addons: initialData?.addons || [],
    allowances: initialData?.allowances || []
  })

  const [addonTemp, setAddonTemp] = useState({ type: "", cost: 0, details: "" })
  const [allowanceTemp, setAllowanceTemp] = useState({ type: "Housing Allowance", amount: 0 })
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [isUploadingEid, setIsUploadingEid] = useState(false)
  const [isUploadingContract, setIsUploadingContract] = useState(false)
  const [isUploadingInsurance, setIsUploadingInsurance] = useState(false)
  const editingEmployee = !!initialData

  const addAllowance = () => {
    if (allowanceTemp.amount <= 0) {
      toast.error("Please specify a valid allowance amount")
      return
    }
    setEmpForm(prev => ({
      ...prev,
      allowances: [...prev.allowances, { ...allowanceTemp }]
    }))
    setAllowanceTemp({ type: "Housing Allowance", amount: 0 })
  }

  const removeAllowance = (index: number) => {
    setEmpForm(prev => ({
      ...prev,
      allowances: prev.allowances.filter((_: any, idx: number) => idx !== index)
    }))
  }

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
      addons: prev.addons.filter((_: any, idx: number) => idx !== index)
    }))
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: "photo" | "eid" | "contract" | "insurance") => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append("file", file)

    try {
      if (type === "photo") setIsUploadingPhoto(true)
      if (type === "eid") setIsUploadingEid(true)
      if (type === "contract") setIsUploadingContract(true)
      if (type === "insurance") setIsUploadingInsurance(true)

      const fileUrl = await uploadFile(formData)
      if (fileUrl) {
        const cleanFileId = fileUrl.replace(/^\/api\/files\//, "")
        setEmpForm(prev => ({
          ...prev,
          [`${type}FileId`]: cleanFileId
        }))
        toast.success(`${type.toUpperCase()} uploaded successfully!`)
      } else {
        toast.error("Upload failed: No URL returned")
      }
    } catch (error) {
      toast.error("Upload failed")
    } finally {
      setIsUploadingPhoto(false)
      setIsUploadingEid(false)
      setIsUploadingContract(false)
      setIsUploadingInsurance(false)
    }
  }

  const handleSaveEmployee = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // Auto-generate employee code if new
    let employeeCode = initialData?.employeeCode
    if (!employeeCode) {
      const year = new Date().getFullYear()
      const deptCode = empForm.department.substring(0,3).toUpperCase()
      const randomSeq = Math.floor(1000 + Math.random() * 9000)
      employeeCode = `EMP-${year}-${deptCode}-${randomSeq}`
    }
    
    // Prepare final payload
    const finalData = {
      ...empForm,
      employeeCode,
    }

    try {
      if (initialData) {
        await updateEmployee(initialData.id, finalData)
        toast.success("Employee Profile Updated")
      } else {
        await createEmployee(finalData)
        toast.success("Employee Profile Created")
      }
      router.push("/dashboard/hr")
      router.refresh()
    } catch (err: any) {
      toast.error(err.message || "Failed to save employee")
    }
  }

  return (
    <div className="bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden flex flex-col w-full">
      <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative shrink-0">
         <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
         <div className="absolute bottom-0 left-0 w-48 h-48 bg-emerald-500/10 rounded-full -ml-24 -mb-24 blur-2xl" />
         <div className="relative z-10 flex items-center gap-3">
            <button type="button" onClick={() => router.push('/dashboard/hr')} className="h-10 w-10 mr-4 rounded-xl bg-white/10 hover:bg-white/20 transition flex items-center justify-center">
              <ArrowLeft className="h-5 w-5 text-white" />
            </button>
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
               <Users className="h-6 w-6 text-emerald-400" />
            </div>
            <div>
               <h2 className="text-2xl font-black tracking-tight">{editingEmployee ? "Edit Employee Profile" : "Register Employee Profile"}</h2>
               <p className="text-white/60 text-sm font-medium">Compliance Lockers & Amortized Resources</p>
            </div>
         </div>
      </div>

      <div className="p-8">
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
                    
                    {/* Compliance & Verification Dates */}
                    <div className="space-y-4">
                      <div className="border-b pb-2">
                        <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F]">
                          Compliance & Verification Dates
                        </h3>
                        <p className="text-[11px] text-slate-400 font-medium">
                          Official UAE legal identity, visa, labor, and medical insurance records
                        </p>
                      </div>

                      {/* 1. Emirates ID */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                          1. Emirates ID
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Emirates ID No</Label>
                            <Input
                              value={empForm.eid}
                              onChange={e => setEmpForm(p => ({ ...p, eid: e.target.value }))}
                              placeholder="784-1994-3609430-6"
                              className="font-mono text-xs font-bold"
                              required
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">EID Expiry Date</Label>
                            <Input
                              type="date"
                              value={empForm.eidExpiryDate}
                              onChange={e => setEmpForm(p => ({ ...p, eidExpiryDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 2. Passport */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                          2. Passport
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Passport ID</Label>
                            <Input
                              value={empForm.passportId}
                              onChange={e => setEmpForm(p => ({ ...p, passportId: e.target.value }))}
                              placeholder="e.g. AS093336"
                              className="font-mono text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Passport Issue Date</Label>
                            <Input
                              type="date"
                              value={empForm.passportIssueDate}
                              onChange={e => setEmpForm(p => ({ ...p, passportIssueDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Passport Expiry Date</Label>
                            <Input
                              type="date"
                              value={empForm.passportExpiryDate}
                              onChange={e => setEmpForm(p => ({ ...p, passportExpiryDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 3. Resident Visa */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                          3. Resident Visa
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Resident Visa Number</Label>
                            <Input
                              value={empForm.visaNumber}
                              onChange={e => setEmpForm(p => ({ ...p, visaNumber: e.target.value }))}
                              placeholder="e.g. 201/2024/..."
                              className="font-mono text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Visa Expiry Date</Label>
                            <Input
                              type="date"
                              value={empForm.visaExpiryDate}
                              onChange={e => setEmpForm(p => ({ ...p, visaExpiryDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 4. Labour Card & Contract */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                          4. Labour Card & Contract
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Labour Card ID</Label>
                            <Input
                              value={empForm.labourCardId}
                              onChange={e => setEmpForm(p => ({ ...p, labourCardId: e.target.value }))}
                              placeholder="e.g. 127152226"
                              className="font-mono text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Labour Card Expiry Date</Label>
                            <Input
                              type="date"
                              value={empForm.labourCardExpiryDate}
                              onChange={e => setEmpForm(p => ({ ...p, labourCardExpiryDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Contract Expiry Date</Label>
                            <Input
                              type="date"
                              value={empForm.contractExpiryDate}
                              onChange={e => setEmpForm(p => ({ ...p, contractExpiryDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 5. Insurance Card */}
                      <div className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 space-y-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                          5. Medical Insurance Card
                        </span>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Insurance Policy / Card No</Label>
                            <Input
                              value={empForm.insuranceDetails}
                              onChange={e => setEmpForm(p => ({ ...p, insuranceDetails: e.target.value }))}
                              placeholder="e.g. METLIFE - Policy #98124"
                              className="text-xs font-bold"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-[10px] uppercase font-bold text-slate-500">Insurance Expiry Date</Label>
                            <Input
                              type="date"
                              value={empForm.insuranceExpiryDate}
                              onChange={e => setEmpForm(p => ({ ...p, insuranceExpiryDate: e.target.value }))}
                              className="text-xs font-bold"
                            />
                          </div>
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
                            <SelectItem value="Al Jedar Trading LLC">Al Jedar Trading LLC</SelectItem>
                            <SelectItem value="Jedar Steel Factory LLC">Jedar Steel Factory LLC</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="contractNumber" className="text-[10px] uppercase font-black tracking-widest text-slate-400">JSF Contract Number</Label>
                        <Input id="contractNumber" value={empForm.contractNumber} onChange={e => setEmpForm(p => ({ ...p, contractNumber: e.target.value }))} placeholder="JSF-CONT-001" />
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

                    {/* Salary Allowances Breakdown */}
                    <div className="space-y-3 pt-2">
                      <Label className="text-[10px] uppercase font-black tracking-widest text-slate-400">Salary Allowances Breakdown (UAE Law)</Label>
                      <div className="grid grid-cols-3 gap-2 items-end bg-slate-50 p-4 rounded-xl border border-slate-100">
                        <div className="space-y-1">
                          <Label className="text-[9px] text-slate-500">Allowance Type</Label>
                          <Select value={allowanceTemp.type} onValueChange={(val) => setAllowanceTemp(p => ({ ...p, type: val }))}>
                            <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select" /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Housing Allowance">Housing Allowance</SelectItem>
                              <SelectItem value="Transport Allowance">Transport Allowance</SelectItem>
                              <SelectItem value="Food Allowance">Food Allowance</SelectItem>
                              <SelectItem value="Communication Allowance">Communication Allowance</SelectItem>
                              <SelectItem value="Other Allowance">Other Allowance</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[9px] text-slate-500">Amount (AED)</Label>
                          <Input type="number" className="h-9 text-xs" value={allowanceTemp.amount || ""} onChange={e => setAllowanceTemp(p => ({ ...p, amount: parseFloat(e.target.value) || 0 }))} placeholder="1500" />
                        </div>
                        <Button type="button" onClick={addAllowance} className="h-9 bg-[#17686F] hover:bg-[#125358] text-white text-[10px] font-bold uppercase rounded-lg">
                          + Add
                        </Button>
                      </div>

                      {empForm.allowances.length > 0 && (
                        <div className="space-y-1.5 mt-2">
                          {empForm.allowances.map((al: any, idx: number) => (
                            <div key={idx} className="flex justify-between items-center p-2.5 border rounded-lg bg-white text-xs">
                              <span className="font-semibold text-slate-700">{al.type}</span>
                              <div className="flex items-center gap-3">
                                <span className="font-black text-slate-900">AED {al.amount.toLocaleString()}</span>
                                <Button type="button" variant="ghost" size="icon" onClick={() => removeAllowance(idx)} className="h-6 w-6 text-red-500 hover:bg-red-50">
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                
                    
                    {/* Upload Section */}
                    <div className="space-y-4">
                  <h3 className="text-xs font-black uppercase tracking-widest text-[#17686F] border-b pb-2">Document Lockers Upload</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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

                    <div className="border border-dashed border-slate-200 rounded-2xl p-4 text-center space-y-2 flex flex-col justify-between min-h-[120px]">
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Insurance Card</span>
                      {empForm.insuranceFileId ? (
                        <div className="flex items-center justify-center gap-2 bg-slate-50 p-2 rounded-xl border">
                          <FileText className="h-5 w-5 text-emerald-600" />
                          <span className="text-[10px] font-bold text-emerald-600 uppercase">Card Linked</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer bg-slate-50 hover:bg-slate-100 p-3 rounded-xl border flex flex-col items-center gap-1">
                          <Upload className="h-4 w-4 text-slate-400" />
                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-500">
                            {isUploadingInsurance ? "Uploading..." : "Upload Insurance Card"}
                          </span>
                          <input type="file" accept="application/pdf,image/*" onChange={e => handleFileUpload(e, "insurance")} className="hidden" />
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
                      {empForm.addons.map((addon: any, idx: number) => (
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
                  <Button type="button" variant="outline" onClick={() => router.push("/dashboard/hr")} className="rounded-xl h-12 uppercase text-xs tracking-wider">
                    Cancel
                  </Button>
                  <Button type="submit" className="rounded-xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest h-12 px-8">
                    {editingEmployee ? "Update Profile" : "Register Employee"}
                  </Button>
                </div>
              </form>
      </div>
    </div>
  )
}
