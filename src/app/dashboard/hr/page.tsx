export const dynamic = "force-dynamic"

import React from "react"
import { prisma } from "@/lib/prisma"
import HRDashboard from "@/components/hr/hr-dashboard"

export default async function HRPage() {
  try {
    const employees = await prisma.employee.findMany({
      include: {
        addons: true,
        reminders: {
          orderBy: { date: "asc" }
        },
        leaveRequests: {
          orderBy: { createdAt: "desc" }
        }
      },
      orderBy: { employeeCode: "asc" }
    })

    // Serialize dates for Client Component compliance
    const serializedEmployees = employees.map(emp => ({
      ...emp,
      birthDate: emp.birthDate ? emp.birthDate.toISOString() : null,
      joiningDate: emp.joiningDate ? emp.joiningDate.toISOString() : null,
      visaExpiryDate: emp.visaExpiryDate ? emp.visaExpiryDate.toISOString() : null,
      insuranceExpiryDate: emp.insuranceExpiryDate ? emp.insuranceExpiryDate.toISOString() : null,
      eidExpiryDate: emp.eidExpiryDate ? emp.eidExpiryDate.toISOString() : null,
      contractExpiryDate: emp.contractExpiryDate ? emp.contractExpiryDate.toISOString() : null,
      passportIssueDate: emp.passportIssueDate ? emp.passportIssueDate.toISOString() : null,
      passportExpiryDate: emp.passportExpiryDate ? emp.passportExpiryDate.toISOString() : null,
      labourCardExpiryDate: emp.labourCardExpiryDate ? emp.labourCardExpiryDate.toISOString() : null,
      createdAt: emp.createdAt.toISOString(),
      updatedAt: emp.updatedAt.toISOString(),
      reminders: emp.reminders.map(rem => ({
        ...rem,
        date: rem.date.toISOString()
      })),
      leaveRequests: emp.leaveRequests.map(req => ({
        ...req,
        startDate: req.startDate.toISOString(),
        endDate: req.endDate.toISOString(),
        createdAt: req.createdAt.toISOString()
      }))
    }))

    return <HRDashboard initialEmployees={serializedEmployees} />
  } catch (error: any) {
    console.error("Critical HR Module Error:", error)
    return (
      <div className="p-10 text-center bg-white rounded-3xl shadow-xl max-w-2xl mx-auto my-12">
        <h2 className="text-xl font-black text-rose-500 uppercase tracking-widest mb-4">HR Schema Synchronization</h2>
        <p className="text-slate-500 mb-6">Database tables are loading or require synchronization. Please check back in a few seconds.</p>
        <pre className="text-[10px] text-slate-400 bg-slate-50 p-4 rounded-xl overflow-auto text-left">{error.message}</pre>
      </div>
    )
  }
}
