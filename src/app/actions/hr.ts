"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const employeeAddonSchema = z.object({
  type: z.string().min(1, "Type is required"),
  cost: z.number().min(0, "Cost must be positive"),
  details: z.string().optional().nullable()
})

const employeeSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  lastName: z.string().optional().nullable(),
  personalPhone: z.string().min(5, "Valid phone number required"),
  personalEmail: z.string().email("Valid email required"),
  address: z.string().min(2, "Address required"),
  department: z.enum(["Administrative", "Quality", "Fabrication", "Management", "Engineering"]),
  company: z.string().default("Al Jedar Tr. LLC"),
  location: z.string().default("Dubai Main Office"),
  gender: z.string().default("Male"),
  country: z.string().default("India"),
  birthDate: z.string().optional().nullable(),
  
  // New Matrix Spreadsheet Fields
  designation: z.string().optional().nullable(),
  religion: z.string().optional().nullable(),
  maritalStatus: z.string().optional().nullable(),
  joiningDate: z.string().optional().nullable(),
  emergencyContactDetails: z.string().optional().nullable(),
  visaNumber: z.string().optional().nullable(),
  trafficFileNo: z.string().optional().nullable(),
  visaExpiryDate: z.string().optional().nullable(),
  insuranceExpiryDate: z.string().optional().nullable(),
  accessDoorCardNo: z.string().optional().nullable(),
  machineOperatingDetails: z.string().optional().nullable(),

  photoFileId: z.string().optional().nullable(),
  eid: z.string().min(5, "Emirates ID is required"),
  eidFileId: z.string().optional().nullable(),
  eidExpiryDate: z.string().optional().nullable(),
  contractFileId: z.string().optional().nullable(),
  contractExpiryDate: z.string().optional().nullable(),
  passportId: z.string().optional().nullable(),
  passportIssueDate: z.string().optional().nullable(),
  passportExpiryDate: z.string().optional().nullable(),
  labourCardId: z.string().optional().nullable(),
  labourCardExpiryDate: z.string().optional().nullable(),
  salary: z.number().min(0, "Salary must be positive"),
  insuranceCost: z.number().min(0, "Insurance cost must be positive"),
  insuranceDetails: z.string().optional().nullable(),
  leaveAllowance: z.number().default(30.0),
  addons: z.array(employeeAddonSchema).default([])
})

// Generate next autoincrementing Employee Code: EMP-0001, EMP-0002, etc.
async function generateEmployeeCode(): Promise<string> {
  const lastEmployee = await prisma.employee.findFirst({
    orderBy: { employeeCode: 'desc' }
  })
  
  if (!lastEmployee) return "EMP-0001"
  
  const currentNumStr = lastEmployee.employeeCode.replace("EMP-", "")
  const nextNum = parseInt(currentNumStr, 10) + 1
  return `EMP-${nextNum.toString().padStart(4, '0')}`
}

export async function getEmployees() {
  try {
    const employees = await prisma.employee.findMany({
      include: {
        addons: true,
        reminders: {
          orderBy: { date: 'asc' }
        },
        leaveRequests: {
          orderBy: { createdAt: 'desc' }
        }
      },
      orderBy: { employeeCode: 'asc' }
    })
    return { success: true, data: employees }
  } catch (error: any) {
    console.error("Error fetching employees:", error)
    return { success: false, message: "Failed to load employees." }
  }
}

export async function createEmployee(data: any) {
  try {
    const validated = employeeSchema.parse(data)
    const employeeCode = await generateEmployeeCode()

    const employee = await prisma.employee.create({
      data: {
        employeeCode,
        name: validated.name,
        lastName: validated.lastName || null,
        personalPhone: validated.personalPhone,
        personalEmail: validated.personalEmail,
        address: validated.address,
        department: validated.department,
        company: validated.company,
        location: validated.location,
        gender: validated.gender,
        country: validated.country,
        birthDate: validated.birthDate ? new Date(validated.birthDate) : null,
        
        designation: validated.designation || null,
        religion: validated.religion || null,
        maritalStatus: validated.maritalStatus || null,
        joiningDate: validated.joiningDate ? new Date(validated.joiningDate) : null,
        emergencyContactDetails: validated.emergencyContactDetails || null,
        visaNumber: validated.visaNumber || null,
        trafficFileNo: validated.trafficFileNo || null,
        visaExpiryDate: validated.visaExpiryDate ? new Date(validated.visaExpiryDate) : null,
        insuranceExpiryDate: validated.insuranceExpiryDate ? new Date(validated.insuranceExpiryDate) : null,
        accessDoorCardNo: validated.accessDoorCardNo || null,
        machineOperatingDetails: validated.machineOperatingDetails || null,

        photoFileId: validated.photoFileId || null,
        eid: validated.eid,
        eidFileId: validated.eidFileId || null,
        eidExpiryDate: validated.eidExpiryDate ? new Date(validated.eidExpiryDate) : null,
        contractFileId: validated.contractFileId || null,
        contractExpiryDate: validated.contractExpiryDate ? new Date(validated.contractExpiryDate) : null,
        passportId: validated.passportId || null,
        passportIssueDate: validated.passportIssueDate ? new Date(validated.passportIssueDate) : null,
        passportExpiryDate: validated.passportExpiryDate ? new Date(validated.passportExpiryDate) : null,
        labourCardId: validated.labourCardId || null,
        labourCardExpiryDate: validated.labourCardExpiryDate ? new Date(validated.labourCardExpiryDate) : null,
        salary: validated.salary,
        insuranceCost: validated.insuranceCost,
        insuranceDetails: validated.insuranceDetails || null,
        leaveAllowance: validated.leaveAllowance,
        leaveBalance: validated.leaveAllowance, // Initial leave balance matches allowance
        addons: {
          create: validated.addons.map((a: any) => ({
            type: a.type,
            cost: a.cost,
            details: a.details || null
          }))
        }
      },
      include: { addons: true }
    })

    revalidatePath("/dashboard/hr")
    return { success: true, employee }
  } catch (error: any) {
    console.error("Error creating employee:", error)
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    return { success: false, message: error.message || "Failed to create employee record." }
  }
}

export async function updateEmployee(id: string, data: any) {
  try {
    const validated = employeeSchema.parse(data)

    // Delete existing addons and recreate
    await prisma.employeeAddon.deleteMany({
      where: { employeeId: id }
    })

    const employee = await prisma.employee.update({
      where: { id },
      data: {
        name: validated.name,
        lastName: validated.lastName || null,
        personalPhone: validated.personalPhone,
        personalEmail: validated.personalEmail,
        address: validated.address,
        department: validated.department,
        company: validated.company,
        location: validated.location,
        gender: validated.gender,
        country: validated.country,
        birthDate: validated.birthDate ? new Date(validated.birthDate) : null,
        
        designation: validated.designation || null,
        religion: validated.religion || null,
        maritalStatus: validated.maritalStatus || null,
        joiningDate: validated.joiningDate ? new Date(validated.joiningDate) : null,
        emergencyContactDetails: validated.emergencyContactDetails || null,
        visaNumber: validated.visaNumber || null,
        trafficFileNo: validated.trafficFileNo || null,
        visaExpiryDate: validated.visaExpiryDate ? new Date(validated.visaExpiryDate) : null,
        insuranceExpiryDate: validated.insuranceExpiryDate ? new Date(validated.insuranceExpiryDate) : null,
        accessDoorCardNo: validated.accessDoorCardNo || null,
        machineOperatingDetails: validated.machineOperatingDetails || null,

        photoFileId: validated.photoFileId || null,
        eid: validated.eid,
        eidFileId: validated.eidFileId || null,
        eidExpiryDate: validated.eidExpiryDate ? new Date(validated.eidExpiryDate) : null,
        contractFileId: validated.contractFileId || null,
        contractExpiryDate: validated.contractExpiryDate ? new Date(validated.contractExpiryDate) : null,
        passportId: validated.passportId || null,
        passportIssueDate: validated.passportIssueDate ? new Date(validated.passportIssueDate) : null,
        passportExpiryDate: validated.passportExpiryDate ? new Date(validated.passportExpiryDate) : null,
        labourCardId: validated.labourCardId || null,
        labourCardExpiryDate: validated.labourCardExpiryDate ? new Date(validated.labourCardExpiryDate) : null,
        salary: validated.salary,
        insuranceCost: validated.insuranceCost,
        insuranceDetails: validated.insuranceDetails || null,
        leaveAllowance: validated.leaveAllowance,
        addons: {
          create: validated.addons.map((a: any) => ({
            type: a.type,
            cost: a.cost,
            details: a.details || null
          }))
        }
      },
      include: { addons: true }
    })

    revalidatePath("/dashboard/hr")
    return { success: true, employee }
  } catch (error: any) {
    console.error("Error updating employee:", error)
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    return { success: false, message: error.message || "Failed to update employee record." }
  }
}

export async function addEmployeeReminder(employeeId: string, text: string, dateStr: string) {
  try {
    const reminder = await prisma.employeeReminder.create({
      data: {
        employeeId,
        text,
        date: new Date(dateStr),
        completed: false
      }
    })
    revalidatePath("/dashboard/hr")
    return { success: true, reminder }
  } catch (error: any) {
    console.error("Error adding reminder:", error)
    return { success: false, message: "Failed to add reminder." }
  }
}

export async function toggleEmployeeReminder(id: string, completed: boolean) {
  try {
    await prisma.employeeReminder.update({
      where: { id },
      data: { completed }
    })
    revalidatePath("/dashboard/hr")
    return { success: true }
  } catch (error: any) {
    console.error("Error toggling reminder:", error)
    return { success: false, message: "Failed to update reminder." }
  }
}

export async function deleteEmployee(id: string) {
  try {
    await prisma.employee.delete({
      where: { id }
    })
    revalidatePath("/dashboard/hr")
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting employee:", error)
    return { success: false, message: "Failed to delete employee record." }
  }
}

export async function submitLeaveRequest(data: {
  employeeId: string
  startDate: string
  endDate: string
  days: number
  reason: string
  signature: string | null
}) {
  try {
    if (!data.employeeId) throw new Error("Employee selection required")
    if (!data.startDate || !data.endDate) throw new Error("Start and End dates are required")
    if (data.days <= 0) throw new Error("Number of days must be greater than 0")
    if (!data.reason) throw new Error("Reason for leave is required")

    // Fetch employee leave balance
    const employee = await prisma.employee.findUnique({
      where: { id: data.employeeId }
    })

    if (!employee) throw new Error("Employee not found")
    if (employee.leaveBalance < data.days) {
      throw new Error(`Insufficient leave balance. Remaining: ${employee.leaveBalance} days.`)
    }

    const leaveRequest = await prisma.leaveRequest.create({
      data: {
        employeeId: data.employeeId,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        days: data.days,
        reason: data.reason,
        signature: data.signature,
        status: "PENDING"
      }
    })

    revalidatePath("/dashboard/hr")
    return { success: true, leaveRequest }
  } catch (error: any) {
    console.error("Error submitting leave request:", error)
    return { success: false, message: error.message || "Failed to submit leave request." }
  }
}

export async function approveLeaveRequest(id: string) {
  try {
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true }
    })

    if (!leaveRequest) throw new Error("Leave request not found")
    if (leaveRequest.status === "APPROVED") throw new Error("Leave request already approved")

    // Deduct leave balance
    const newBalance = Math.max(0, leaveRequest.employee.leaveBalance - leaveRequest.days)

    await prisma.$transaction([
      prisma.leaveRequest.update({
        where: { id },
        data: { status: "APPROVED" }
      }),
      prisma.employee.update({
        where: { id: leaveRequest.employeeId },
        data: { leaveBalance: newBalance }
      })
    ])

    revalidatePath("/dashboard/hr")
    return { success: true }
  } catch (error: any) {
    console.error("Error approving leave request:", error)
    return { success: false, message: error.message || "Failed to approve leave request." }
  }
}

export async function rejectLeaveRequest(id: string) {
  try {
    await prisma.leaveRequest.update({
      where: { id },
      data: { status: "REJECTED" }
    })
    revalidatePath("/dashboard/hr")
    return { success: true }
  } catch (error: any) {
    console.error("Error rejecting leave request:", error)
    return { success: false, message: "Failed to reject leave request." }
  }
}
