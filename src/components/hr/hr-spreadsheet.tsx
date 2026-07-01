"use client"

import React, { useState } from "react"
import { Search, ChevronDown, Check, X, Building, ShieldAlert, Users, Plus, PenTool, Trash2, Calendar, Download, RefreshCw, FileText, Settings, UploadCloud } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

interface HRSpreadsheetProps {
  employees: any[]
  onEdit: (employee: any) => void
  onDelete: (id: string) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
}

export function HRSpreadsheet({ employees, onEdit, onDelete, searchQuery, setSearchQuery }: HRSpreadsheetProps) {
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return "—"
    const d = new Date(dateString)
    if (isNaN(d.getTime())) return "—"
    return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
  }

  const getStatus = (employee: any) => {
    // Simple logic: if any critical doc expires within 30 days, flag as warning, if expired, critical.
    const today = new Date()
    const checkDate = (dateStr?: string | null) => {
      if (!dateStr) return { status: 'MISSING', days: -1 }
      const d = new Date(dateStr)
      if (isNaN(d.getTime())) return { status: 'MISSING', days: -1 }
      const days = (d.getTime() - today.getTime()) / (1000 * 3600 * 24)
      if (days < 0) return { status: 'EXPIRED', days }
      if (days < 30) return { status: 'WARNING', days }
      return { status: 'ACTIVE', days }
    }

    const eidStat = checkDate(employee.eidExpiryDate)
    const passStat = checkDate(employee.passportExpiryDate)
    const visaStat = checkDate(employee.visaExpiryDate)

    if (eidStat.status === 'EXPIRED' || passStat.status === 'EXPIRED' || visaStat.status === 'EXPIRED') {
      return { label: "CRITICAL", color: "bg-rose-100 text-rose-700 border-rose-200" }
    }
    if (eidStat.status === 'WARNING' || passStat.status === 'WARNING' || visaStat.status === 'WARNING') {
      return { label: "ACTION REQ", color: "bg-amber-100 text-amber-700 border-amber-200" }
    }
    return { label: "ACTIVE", color: "bg-emerald-100 text-emerald-700 border-emerald-200" }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-[2rem] shadow-sm overflow-hidden flex flex-col h-[700px]">
      
      {/* Action Bar */}
      <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between shrink-0 gap-4">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative max-w-sm w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input 
              placeholder="Search directory..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 h-10 rounded-xl bg-white border-slate-200" 
            />
          </div>
          <span className="text-[10px] font-bold text-slate-500 bg-slate-200/50 px-2 py-1 rounded-md">
            {employees.length} Records
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-10 rounded-xl text-xs font-bold gap-2 text-slate-600 bg-white">
            <FileText className="h-4 w-4" /> Export Excel
          </Button>
          <Button variant="outline" className="h-10 rounded-xl text-xs font-bold gap-2 text-slate-600 bg-white">
            <UploadCloud className="h-4 w-4" /> Import Data
          </Button>
        </div>
      </div>

      {/* Spreadsheet Table Container */}
      <div className="flex-1 overflow-auto relative scrollbar-thin scrollbar-thumb-slate-300">
        <table className="w-full text-left text-sm border-collapse whitespace-nowrap min-w-max">
          <thead className="sticky top-0 z-20 bg-slate-100 shadow-[0_1px_0_0_#e2e8f0]">
            {/* Super Headers */}
            <tr>
              <th colSpan={6} className="px-4 py-2 text-center text-[10px] font-black uppercase tracking-widest text-slate-500 border-r border-b border-slate-200 bg-slate-100/80">
                Core Identity
              </th>
              <th colSpan={7} className="px-4 py-2 text-center text-[10px] font-black uppercase tracking-widest text-[#17686F] border-r border-b border-slate-200 bg-[#17686F]/5">
                Personal Information
              </th>
              <th colSpan={4} className="px-4 py-2 text-center text-[10px] font-black uppercase tracking-widest text-indigo-600 border-r border-b border-slate-200 bg-indigo-50/50">
                Passport Details
              </th>
              <th colSpan={5} className="px-4 py-2 text-center text-[10px] font-black uppercase tracking-widest text-emerald-600 border-r border-b border-slate-200 bg-emerald-50/50">
                Visa & National ID
              </th>
              <th colSpan={4} className="px-4 py-2 text-center text-[10px] font-black uppercase tracking-widest text-amber-600 border-b border-slate-200 bg-amber-50/50">
                Operational Details
              </th>
            </tr>
            {/* Sub Headers */}
            <tr className="text-[10px] font-bold text-slate-600 uppercase tracking-wider bg-white">
              {/* Core Identity */}
              <th className="px-4 py-3 border-b border-r border-slate-200 sticky left-0 z-30 bg-white shadow-[1px_0_0_0_#e2e8f0]">Sl. No</th>
              <th className="px-4 py-3 border-b border-r border-slate-200 sticky left-[60px] z-30 bg-white shadow-[1px_0_0_0_#e2e8f0]">Actions</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Status</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Name</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Emp. No</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Designation</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Branch/Location</th>
              
              {/* Personal Info */}
              <th className="px-4 py-3 border-b border-r border-slate-200">Religion</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Gender</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Marital Status</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Joining Date</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Nationality</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Date of Birth</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Contact Details</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Emergency Contact</th>
              
              {/* Passport */}
              <th className="px-4 py-3 border-b border-r border-slate-200">Passport Number</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Issue Date</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Expiry Date</th>
              
              {/* Visa & ID */}
              <th className="px-4 py-3 border-b border-r border-slate-200">UAE Visa Number</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Visa Expiry Date</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">EID No</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Traffic File No</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">EID Expiry Date</th>
              
              {/* Operational */}
              <th className="px-4 py-3 border-b border-r border-slate-200">Insurance Expiry</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Labour Card ID</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Labour Card Expiry</th>
              <th className="px-4 py-3 border-b border-r border-slate-200">Access Door Card No</th>
              <th className="px-4 py-3 border-b border-slate-200">Machine Operating Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={27} className="px-4 py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Users className="h-8 w-8 text-slate-300" />
                    <span className="text-xs font-bold uppercase tracking-widest">No matching records found</span>
                  </div>
                </td>
              </tr>
            ) : (
              employees.map((emp, index) => {
                const stat = getStatus(emp)
                return (
                  <tr key={emp.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-4 py-3 border-r border-slate-100 font-mono text-[10px] text-slate-400 sticky left-0 z-10 bg-white group-hover:bg-slate-50 shadow-[1px_0_0_0_#e2e8f0]">
                      {(index + 1).toString().padStart(3, '0')}
                    </td>
                    <td className="px-4 py-3 border-r border-slate-100 sticky left-[60px] z-10 bg-white group-hover:bg-slate-50 shadow-[1px_0_0_0_#e2e8f0]">
                      <div className="flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" onClick={() => onEdit(emp)} className="h-7 w-7 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700">
                          <PenTool className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => onDelete(emp.id)} className="h-7 w-7 text-rose-500 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-r border-slate-100">
                      <Badge variant="outline" className={`text-[9px] font-bold px-1.5 py-0 ${stat.color}`}>
                        {stat.label}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 border-r border-slate-100 font-bold text-slate-800 flex items-center gap-3 w-64">
                      <Avatar className="h-8 w-8 rounded-lg shrink-0">
                        <AvatarImage src={emp.photoFileId ? `/api/files/${emp.photoFileId}` : ""} />
                        <AvatarFallback className="bg-indigo-50 text-indigo-700 text-[10px] uppercase rounded-lg">
                          {emp.name.substring(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="truncate">
                        <p className="truncate text-xs">{emp.name} {emp.lastName || ""}</p>
                        <p className="text-[9px] font-medium text-slate-400">{emp.company}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-r border-slate-100 font-mono text-xs text-[#17686F] font-bold">{emp.employeeCode}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-semibold text-slate-700">{emp.designation || emp.department || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">{emp.location || "—"}</td>
                    
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">{emp.religion || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">{emp.gender || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">{emp.maritalStatus || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.joiningDate)}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">{emp.country || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.birthDate)}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">
                      <div className="flex flex-col gap-0.5">
                        <span className="truncate max-w-[150px]" title={emp.personalEmail}>{emp.personalEmail}</span>
                        <span className="font-mono text-[10px] text-slate-400">{emp.personalPhone}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600">{emp.emergencyContactDetails || "—"}</td>
                    
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-mono font-medium text-indigo-700">{emp.passportId || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.passportIssueDate)}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.passportExpiryDate)}</td>
                    
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-mono font-medium text-emerald-700">{emp.visaNumber || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.visaExpiryDate)}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-mono font-medium text-emerald-700">{emp.eid || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-mono text-slate-600">{emp.trafficFileNo || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.eidExpiryDate)}</td>
                    
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.insuranceExpiryDate)}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-mono text-slate-600">{emp.labourCardId || "—"}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs text-slate-600 font-mono">{formatDate(emp.labourCardExpiryDate)}</td>
                    <td className="px-4 py-3 border-r border-slate-100 text-xs font-mono text-slate-600">{emp.accessDoorCardNo || "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{emp.machineOperatingDetails || "—"}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
      <div className="p-2 border-t border-slate-200 bg-slate-50 text-[10px] text-slate-400 font-medium text-center flex items-center justify-center gap-4">
        <span>Scroll horizontally to view all fields</span>
      </div>
    </div>
  )
}
