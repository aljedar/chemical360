import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { EmployeeProfileClient } from "@/components/hr/employee-profile-client"

export default async function EmployeeProfilePage({ params }: { params: { id: string } }) {
  const employee = await prisma.employee.findUnique({
    where: { id: params.id },
    include: {
      addons: true,
      assets: {
        orderBy: { assignedDate: 'desc' }
      },
      allowances: true,
      leaveRequests: {
        orderBy: { createdAt: 'desc' }
      },
      auditLogs: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!employee) {
    notFound()
  }

  // Serialize dates
  const serializedEmployee = {
    ...employee,
    birthDate: employee.birthDate ? employee.birthDate.toISOString() : null,
    joiningDate: employee.joiningDate ? employee.joiningDate.toISOString() : null,
    visaExpiryDate: employee.visaExpiryDate ? employee.visaExpiryDate.toISOString() : null,
    insuranceExpiryDate: employee.insuranceExpiryDate ? employee.insuranceExpiryDate.toISOString() : null,
    eidExpiryDate: employee.eidExpiryDate ? employee.eidExpiryDate.toISOString() : null,
    contractExpiryDate: employee.contractExpiryDate ? employee.contractExpiryDate.toISOString() : null,
    passportIssueDate: employee.passportIssueDate ? employee.passportIssueDate.toISOString() : null,
    passportExpiryDate: employee.passportExpiryDate ? employee.passportExpiryDate.toISOString() : null,
    labourCardExpiryDate: employee.labourCardExpiryDate ? employee.labourCardExpiryDate.toISOString() : null,
    createdAt: employee.createdAt.toISOString(),
    updatedAt: employee.updatedAt.toISOString(),
    assets: employee.assets.map(a => ({
      ...a,
      assignedDate: a.assignedDate.toISOString(),
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString()
    })),
    allowances: employee.allowances.map(a => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString()
    })),
    leaveRequests: employee.leaveRequests.map(req => ({
      ...req,
      startDate: req.startDate.toISOString(),
      endDate: req.endDate.toISOString(),
      appliedAt: req.appliedAt.toISOString(),
      createdAt: req.createdAt.toISOString()
    })),
    auditLogs: (employee.auditLogs || []).map(log => ({
      ...log,
      createdAt: log.createdAt.toISOString()
    }))
  }

  return <EmployeeProfileClient employee={serializedEmployee} />
}
