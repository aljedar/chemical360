"use client"

import React, { useState } from "react"
import { Search, ChevronDown, Check, X, Building, ShieldAlert, Users, Plus, PenTool, Trash2, Calendar, Download, RefreshCw, FileText, Settings, UploadCloud, Eye } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import Link from "next/link"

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

      {/* Modern Compact Table Container */}
      <div className="flex-1 overflow-auto relative scrollbar-thin scrollbar-thumb-slate-300 bg-slate-50/30">
        <table className="w-full text-left text-sm border-collapse">
          <thead className="sticky top-0 z-20 bg-white shadow-sm">
            <tr className="text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-200">
              <th className="px-6 py-4">Employee Profile</th>
              <th className="px-6 py-4">Role & Location</th>
              <th className="px-6 py-4">Compliance & IDs</th>
              <th className="px-6 py-4">Contract & Comp</th>
              <th className="px-6 py-4">Leave Balances</th>
              <th className="px-6 py-4 text-center">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {employees.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <Users className="h-8 w-8 text-slate-300" />
                    <span className="text-xs font-bold uppercase tracking-widest">No matching records found</span>
                  </div>
                </td>
              </tr>
            ) : (
              employees.map((emp) => {
                const stat = getStatus(emp)
                return (
                  <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors group">
                    
                    {/* 1. Employee Profile Group */}
                    <td className="px-6 py-4 align-top">
                      <div className="flex items-start gap-4">
                        <Avatar className="h-12 w-12 rounded-2xl shadow-sm border border-slate-100 shrink-0">
                          <AvatarImage src={emp.photoFileId ? `/api/files/${emp.photoFileId}` : ""} />
                          <AvatarFallback className="bg-indigo-50 text-indigo-700 text-xs font-bold uppercase rounded-2xl">
                            {emp.name.substring(0, 2)}
                          </AvatarFallback>
                        </Avatar>
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-black text-slate-900 text-sm">{emp.name} {emp.lastName || ""}</span>
                            <span className="text-[9px] font-black uppercase tracking-widest text-[#17686F] bg-[#17686F]/10 px-2 py-0.5 rounded-md">
                              {emp.internalId || emp.employeeCode}
                            </span>
                          </div>
                          <div className="flex flex-col text-[11px] text-slate-500 font-medium">
                            <span>{emp.personalEmail}</span>
                            <span>{emp.personalPhone}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* 2. Role & Location Group */}
                    <td className="px-6 py-4 align-top">
                      <div className="space-y-1">
                        <p className="font-bold text-slate-800 text-xs">{emp.designation || emp.department || "—"}</p>
                        <p className="text-[11px] text-slate-500 flex items-center gap-1">
                          <Building className="h-3 w-3" /> {emp.company}
                        </p>
                        <p className="text-[11px] text-slate-400">{emp.location || "—"}</p>
                      </div>
                    </td>

                    {/* 3. Compliance & IDs Group */}
                    <td className="px-6 py-4 align-top">
                      <div className="space-y-2">
                        <div className="flex justify-between items-center max-w-[200px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Emirates ID</span>
                          <span className="text-[11px] font-mono font-medium text-slate-700">{emp.eid || "—"}</span>
                        </div>
                        <div className="flex justify-between items-center max-w-[200px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">EID Expiry</span>
                          <span className={`text-[11px] font-mono font-bold ${
                            getStatus({ eidExpiryDate: emp.eidExpiryDate }).label === 'ACTIVE' ? 'text-emerald-600' : 'text-rose-500'
                          }`}>
                            {formatDate(emp.eidExpiryDate)}
                          </span>
                        </div>
                        <div className="flex justify-between items-center max-w-[200px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Passport Exp</span>
                          <span className="text-[11px] font-mono text-slate-600">{formatDate(emp.passportExpiryDate)}</span>
                        </div>
                      </div>
                    </td>

                    {/* NEW: Contract & Comp */}
                    <td className="px-6 py-4 align-middle">
                      <div className="flex flex-col gap-1.5 min-w-[150px]">
                        <div className="flex justify-between items-center max-w-[200px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Country</span>
                          <span className="text-[11px] font-medium text-slate-700">{emp.country || "—"}</span>
                        </div>
                        <div className="flex justify-between items-center max-w-[200px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Contract No</span>
                          <span className="text-[11px] font-mono font-medium text-slate-700">{emp.contractNumber || "—"}</span>
                        </div>
                        <div className="flex justify-between items-center max-w-[200px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Total Salary</span>
                          <span className="text-[11px] font-bold text-[#17686F]">
                            {(emp.salary + (emp.allowances?.reduce((sum: any, a: any) => sum + a.amount, 0) || 0)).toLocaleString()} AED
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* NEW: Leave Balances */}
                    <td className="px-6 py-4 align-middle">
                      <div className="flex flex-col gap-1.5 min-w-[120px]">
                        <div className="flex justify-between items-center max-w-[160px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Annual</span>
                          <span className="text-[11px] font-bold text-indigo-600">{Math.max(0, (emp.maxAnnualLeave || 0) - (emp.leaveRequests?.filter((r: any) => r.type === "Annual Leave" && r.status === "APPROVED").reduce((sum: number, r: any) => sum + r.days, 0) || 0))} Days</span>
                        </div>
                        <div className="flex justify-between items-center max-w-[160px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Sick</span>
                          <span className="text-[11px] font-bold text-rose-500">{Math.max(0, (emp.maxSickLeave || 0) - (emp.leaveRequests?.filter((r: any) => r.type === "Sick Leave" && r.status === "APPROVED").reduce((sum: number, r: any) => sum + r.days, 0) || 0))} Days</span>
                        </div>
                        <div className="flex justify-between items-center max-w-[160px]">
                          <span className="text-[10px] font-bold text-slate-400 uppercase">Maternity</span>
                          <span className="text-[11px] font-bold text-emerald-500">{Math.max(0, (emp.maxMaternityLeave || 0) - (emp.leaveRequests?.filter((r: any) => r.type === "Maternity Leave" && r.status === "APPROVED").reduce((sum: number, r: any) => sum + r.days, 0) || 0))} Days</span>
                        </div>
                      </div>
                    </td>

                    {/* 4. Status Badge */}
                    <td className="px-6 py-4 align-middle text-center">
                      <Badge variant="outline" className={`text-[10px] font-black uppercase tracking-widest px-3 py-1 ${stat.color}`}>
                        {stat.label}
                      </Badge>
                    </td>

                    {/* 5. Actions */}
                    <td className="px-6 py-4 align-middle text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Link href={`/dashboard/hr/${emp.id}`}>
                          <Button variant="outline" size="sm" className="h-8 border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-bold text-[10px] uppercase tracking-wider rounded-lg gap-2">
                            <Eye className="h-3 w-3" /> View Profile
                          </Button>
                        </Link>
                        <div className="flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity ml-2">
                          <Button variant="ghost" size="icon" onClick={() => onEdit(emp)} className="h-8 w-8 text-slate-400 hover:bg-slate-100 hover:text-slate-700 rounded-lg">
                            <PenTool className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => onDelete(emp.id)} className="h-8 w-8 text-slate-400 hover:bg-rose-50 hover:text-rose-600 rounded-lg">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
