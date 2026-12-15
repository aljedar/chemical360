"use server"
import { getServerSession } from "next-auth"
import { authOptions, requireHROrAdmin, requireEmployee } from "@/lib/auth"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { calculateEmployeeLeaveAccrual } from "@/lib/leave-calculator"

const employeeAddonSchema = z.object({
  type: z.string().min(1, "Type is required"),
  cost: z.number().min(0, "Cost must be positive"),
  details: z.string().optional().nullable()
})

const employeeAssetSchema = z.object({
  category: z.string(),
  details: z.string(),
  assignedDate: z.string().optional()
})

const employeeAllowanceSchema = z.object({
  type: z.string(),
  amount: z.number().min(0)
})

const employeeSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  lastName: z.string().optional().nullable(),
  personalPhone: z.string().min(5, "Valid phone number required"),
  personalEmail: z.string().email("Valid email required"),
  address: z.string().min(2, "Address required"),
  department: z.enum(["Administrative", "Quality", "Fabrication", "Management", "Engineering"]),
  company: z.string().default("Rockany Construction Chemicals"),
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
  insuranceFileId: z.string().optional().nullable(),
  passportId: z.string().optional().nullable(),
  passportIssueDate: z.string().optional().nullable(),
  passportExpiryDate: z.string().optional().nullable(),
  labourCardId: z.string().optional().nullable(),
  labourCardExpiryDate: z.string().optional().nullable(),
  salary: z.number().min(0, "Salary must be positive"),
  insuranceCost: z.number().min(0, "Insurance cost must be positive"),
  insuranceDetails: z.string().optional().nullable(),
  leaveAllowance: z.number().default(30.0),
  addons: z.array(employeeAddonSchema).default([]),
  allowances: z.array(employeeAllowanceSchema).default([])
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
  await requireHROrAdmin();

  try {
    const employees = await prisma.employee.findMany({
      orderBy: { employeeCode: 'asc' }
    })

    // TEMPORARY MIGRATION
    for (const emp of employees) {
      if (!emp.internalId && emp.birthDate) {
        const firstInitial = emp.name.trim().charAt(0).toUpperCase() || 'X'
        const lastInitial = emp.lastName?.trim().charAt(0).toUpperCase() || 'X'
        const bd = new Date(emp.birthDate)
        const dd = bd.getDate().toString().padStart(2, '0')
        const mm = (bd.getMonth() + 1).toString().padStart(2, '0')
        const internalId = `${firstInitial}${lastInitial}${dd}${mm}`

        await prisma.employee.update({
          where: { id: emp.id },
          data: { internalId }
        })
      }
    }
    // END TEMPORARY MIGRATION

    const updatedEmployees = await prisma.employee.findMany({
      include: {
        addons: true,
        assets: true,
        allowances: true,
        reminders: {
          orderBy: { date: 'asc' }
        }
      },
      orderBy: { employeeCode: 'asc' }
    })
    return { success: true, data: updatedEmployees }
  } catch (error: any) {
    console.error("Error fetching employees:", error)
    return { success: false, message: "Failed to load employees." }
  }
}

export async function getEmployeeById(id: string) {
  await requireHROrAdmin();

  try {
    const employee = await prisma.employee.findUnique({
      where: { id },
      include: {
        addons: true,
        assets: true,
        allowances: true,
        reminders: {
          orderBy: { date: 'asc' }
        },
        leaveRequests: {
          orderBy: { startDate: 'desc' }
        }
      }
    })
    return employee
  } catch (error) {
    console.error("Error fetching employee by id:", error)
    return null
  }
}

function generateInternalId(name: string, lastName: string | null | undefined, birthDateStr: string | null | undefined): string | null {
  if (!birthDateStr) return null
  const bd = new Date(birthDateStr)
  if (isNaN(bd.getTime())) return null
  
  const firstInitial = name.trim().charAt(0).toUpperCase() || 'X'
  const lastInitial = lastName?.trim().charAt(0).toUpperCase() || 'X'
  const dd = bd.getDate().toString().padStart(2, '0')
  const mm = (bd.getMonth() + 1).toString().padStart(2, '0')
  return `${firstInitial}${lastInitial}${dd}${mm}`
}

export async function createEmployee(data: any) {
  await requireHROrAdmin();

  try {
    const validated = employeeSchema.parse(data)
    const employeeCode = await generateEmployeeCode()
    const internalId = generateInternalId(validated.name, validated.lastName, validated.birthDate)

    const employee = await prisma.employee.create({
      data: {
        employeeCode,
        internalId,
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
        insuranceFileId: validated.insuranceFileId || null,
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
        contractNumber: data.contractNumber || null,
        addons: {
          create: validated.addons.map((a: any) => ({
            type: a.type,
            cost: a.cost,
            details: a.details || null
          }))
        },
        allowances: {
          create: validated.allowances.map((al: any) => ({
            type: al.type,
            amount: al.amount
          }))
        },
        auditLogs: {
          create: {
            action: "REGISTERED",
            category: "CORPORATE",
            title: "Employee Profile Registered",
            details: `Registered ${validated.name} ${validated.lastName || ""} under ${validated.company} (${validated.department})`,
            performedBy: "HR Admin"
          }
        }
      },
      include: { addons: true, allowances: true, auditLogs: true }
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
  await requireHROrAdmin();

  try {
    const validated = employeeSchema.parse(data)
    const internalId = generateInternalId(validated.name, validated.lastName, validated.birthDate)

    // Delete existing addons and recreate
    await prisma.employeeAddon.deleteMany({
      where: { employeeId: id }
    })

    const employee = await prisma.employee.update({
      where: { id },
      data: {
        internalId,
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
        insuranceFileId: validated.insuranceFileId || null,
        passportId: validated.passportId || null,
        passportIssueDate: validated.passportIssueDate ? new Date(validated.passportIssueDate) : null,
        passportExpiryDate: validated.passportExpiryDate ? new Date(validated.passportExpiryDate) : null,
        labourCardId: validated.labourCardId || null,
        labourCardExpiryDate: validated.labourCardExpiryDate ? new Date(validated.labourCardExpiryDate) : null,
        salary: validated.salary,
        insuranceCost: validated.insuranceCost,
        insuranceDetails: validated.insuranceDetails || null,
        leaveAllowance: validated.leaveAllowance,
        contractNumber: data.contractNumber !== undefined ? data.contractNumber : undefined,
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

export async function uploadEmployeePhoto(employeeId: string, formData: FormData) {
  await requireHROrAdmin();

  try {
    const file = formData.get("file") as File
    if (!file) throw new Error("No file provided")

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const savedFile = await prisma.fileStorage.create({
      data: {
        name: file.name,
        data: buffer,
        mimeType: file.type || "image/jpeg"
      }
    })

    await prisma.employee.update({
      where: { id: employeeId },
      data: { photoFileId: savedFile.id }
    })

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${employeeId}`)
    return { success: true, url: `/api/files/${savedFile.id}` }
  } catch (error: any) {
    console.error("Error uploading photo:", error)
    return { success: false, message: "Failed to upload photo" }
  }
}

export async function uploadEmployeeDocument(
  employeeId: string,
  documentType: "insurance" | "eid" | "contract" | "photo",
  formData: FormData
) {
  const session = await requireHROrAdmin();

  try {
    const file = formData.get("file") as File
    if (!file) throw new Error("No file provided")

    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const savedFile = await prisma.fileStorage.create({
      data: {
        name: file.name,
        data: buffer,
        mimeType: file.type || "application/octet-stream"
      }
    })

    const updateData: Record<string, string> = {}
    if (documentType === "insurance") updateData.insuranceFileId = savedFile.id
    else if (documentType === "eid") updateData.eidFileId = savedFile.id
    else if (documentType === "contract") updateData.contractFileId = savedFile.id
    else if (documentType === "photo") updateData.photoFileId = savedFile.id

    await prisma.$transaction([
      prisma.employee.update({
        where: { id: employeeId },
        data: updateData
      }),
      prisma.employeeAuditLog.create({
        data: {
          employeeId,
          action: "DOCUMENT_UPLOADED",
          category: "DOCUMENTS",
          title: `Uploaded ${documentType.toUpperCase()} Document`,
          details: `Uploaded file: ${file.name} (${file.type})`,
          performedBy: session.user?.name || "HR Manager"
        }
      })
    ])

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${employeeId}`)
    revalidatePath("/emp")

    return { success: true, fileId: savedFile.id, url: `/api/files/${savedFile.id}` }
  } catch (error: any) {
    console.error(`Error uploading ${documentType} document:`, error)
    return { success: false, message: error.message || `Failed to upload ${documentType} document` }
  }
}

export async function addEmployeeReminder(employeeId: string, text: string, dateStr: string) {
  await requireHROrAdmin();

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
    revalidatePath(`/dashboard/hr/${employeeId}`)
    return { success: true, reminder }
  } catch (error: any) {
    console.error("Error adding reminder:", error)
    return { success: false, message: "Failed to add reminder." }
  }
}

export async function updateEmployeeBanking(id: string, data: { bankName: string, bankAccountNumber: string, bankIban: string }) {
  await requireHROrAdmin();

  try {
    await prisma.employee.update({
      where: { id },
      data: {
        bankName: data.bankName,
        bankAccountNumber: data.bankAccountNumber,
        bankIban: data.bankIban
      }
    });

    await prisma.employeeAuditLog.create({
      data: {
        employeeId: id,
        action: "BANKING_UPDATED",
        category: "CORPORATE",
        title: "Bank Account Details Updated",
        details: `Updated Bank: ${data.bankName || "—"}, IBAN: ${data.bankIban || "—"}`,
        performedBy: "HR Admin"
      }
    });

    revalidatePath(`/dashboard/hr/${id}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function addEmployeeAsset(id: string, data: { category: string, details: string, assignedDate?: string }) {
  await requireHROrAdmin();

  try {
    const validated = employeeAssetSchema.parse(data);
    await prisma.employeeAsset.create({
      data: {
        employeeId: id,
        category: validated.category,
        details: validated.details,
        ...(validated.assignedDate && { assignedDate: new Date(validated.assignedDate) })
      }
    });

    await prisma.employeeAuditLog.create({
      data: {
        employeeId: id,
        action: "ASSET_ASSIGNED",
        category: "ASSET",
        title: `Asset Assigned: ${validated.category}`,
        details: `${validated.details}`,
        performedBy: "HR Admin"
      }
    });

    revalidatePath(`/dashboard/hr/${id}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function removeEmployeeAsset(assetId: string, employeeId: string) {
  await requireHROrAdmin();

  try {
    await prisma.employeeAsset.delete({ where: { id: assetId } });
    revalidatePath(`/dashboard/hr/${employeeId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error.message };
  }
}

export async function updateEmployeeAllowances(id: string, allowances: { type: string, amount: number }[]) {
  await requireHROrAdmin();

  try {
    await prisma.employeeAllowance.deleteMany({
      where: { employeeId: id }
    })
    
    if (allowances.length > 0) {
      await prisma.employeeAllowance.createMany({
        data: allowances.map(a => ({
          employeeId: id,
          type: a.type,
          amount: a.amount
        }))
      })
    }

    const totalAllowances = allowances.reduce((sum, a) => sum + a.amount, 0)
    await prisma.employeeAuditLog.create({
      data: {
        employeeId: id,
        action: "ALLOWANCE_UPDATED",
        category: "COMPENSATION",
        title: "Salary Allowances Adjusted",
        details: `Updated ${allowances.length} allowance line item(s). Total Allowance: AED ${totalAllowances.toLocaleString()}`,
        performedBy: "HR Admin"
      }
    });

    revalidatePath("/dashboard/human-resources/employees")
    revalidatePath(`/dashboard/human-resources/employees/${id}`)
    return { success: true }
  } catch (error: any) {
    return { success: false, message: error.message || "Failed to update allowances." }
  }
}

export async function updateEmployeeOperationalMatrix(id: string, data: any) {
  await requireHROrAdmin();

  try {
    await prisma.employee.update({
      where: { id },
      data: {
        uaeDrivingLicense: data.uaeDrivingLicense || null,
        safetyShoesNo: data.safetyShoesNo || null,
        safetyUniformSize: data.safetyUniformSize || null,
        ppeHighVizVest: data.ppeHighVizVest === true,
        idCardIssued: data.idCardIssued === true,
        carPlate: data.carPlate || null,
        mulkiya: data.mulkiya || null,
        carInsurance: data.carInsurance || null,
        laptopId: data.laptopId || null,
        techEmail: data.techEmail || null,
        simCardNumber: data.simCardNumber || null,
        deploymentMonth: data.deploymentMonth || null,
      }
    });
    
    revalidatePath(`/dashboard/human-resources/employees/${id}`);
    revalidatePath("/dashboard/human-resources/employees");
    return { success: true };
  } catch (error: any) {
    return { success: false, message: error.message || "Failed to update operational matrix." };
  }
}

export async function toggleEmployeeReminder(id: string, completed: boolean) {
  await requireHROrAdmin();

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
  await requireHROrAdmin();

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
  type: string
  startDate: string
  endDate: string
  days: number
  reason: string
  signature: string | null
  managerSignature?: string | null
  managerName?: string | null
}) {
  await requireHROrAdmin();

  try {
    if (!data.employeeId) throw new Error("Employee selection required")
    if (!data.startDate || !data.endDate) throw new Error("Start and End dates are required")
    if (data.days <= 0) throw new Error("Number of days must be greater than 0")
    if (!data.reason) throw new Error("Reason for leave is required")

    // Fetch employee leave balance
    const employee = await prisma.employee.findUnique({
      where: { id: data.employeeId },
      include: { leaveRequests: true }
    })

    if (!employee) throw new Error("Employee not found")

    const type = data.type || "Annual Leave"

    // Check 6-month probation rule for Annual Leave
    if (type === "Annual Leave" && employee.joiningDate) {
      const sixMonthsAgo = new Date()
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6)
      if (new Date(employee.joiningDate) > sixMonthsAgo) {
        throw new Error("Annual Leave is disabled during the 6-month probation period.")
      }
    }

    if (type !== "Unpaid Leave") {
      const approvedLeaveOfSameType = employee.leaveRequests
        ?.filter((r: any) => r.type === type && (r.status === "APPROVED" || r.status === "PENDING"))
        .reduce((sum: number, r: any) => sum + r.days, 0) || 0

      let balance = 0
      if (type === "Annual Leave") balance = employee.maxAnnualLeave - approvedLeaveOfSameType
      else if (type === "Sick Leave") balance = Math.max(45, employee.maxSickLeave || 45) - approvedLeaveOfSameType
      else if (type === "Maternity Leave") balance = employee.maxMaternityLeave - approvedLeaveOfSameType

      if (balance < data.days) {
        throw new Error(`Insufficient ${type} balance. Remaining: ${balance} days.`)
      }
    }

    // Generate unique reference number
    const count = await prisma.leaveRequest.count()
    const referenceNumber = `LR-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`

    const isDirectlyApproved = Boolean(data.managerSignature)

    const dbOperations: any[] = [
      prisma.leaveRequest.create({
        data: {
          referenceNumber,
          employeeId: data.employeeId,
          type: data.type || "Annual Leave",
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          days: data.days,
          reason: data.reason,
          signature: data.signature,
          managerSignature: data.managerSignature || null,
          managerName: data.managerName || null,
          status: isDirectlyApproved ? "APPROVED" : "PENDING"
        }
      })
    ]

    if (isDirectlyApproved && type === "Annual Leave") {
      const newBalance = Math.max(0, employee.leaveBalance - data.days)
      dbOperations.push(
        prisma.employee.update({
          where: { id: data.employeeId },
          data: { leaveBalance: newBalance }
        })
      )
    }

    if (isDirectlyApproved) {
      dbOperations.push(
        prisma.employeeAuditLog.create({
          data: {
            employeeId: data.employeeId,
            action: "LEAVE_APPROVED",
            category: "LEAVE",
            title: `Direct Leave Approval (${referenceNumber})`,
            details: `Registered and approved ${type} of ${data.days} days by ${data.managerName || "Management"}.`,
            performedBy: data.managerName || "Management"
          }
        })
      )
    }

    const [leaveRequest] = await prisma.$transaction(dbOperations)

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${data.employeeId}`)
    return { success: true, leaveRequest }
  } catch (error: any) {
    console.error("Error submitting leave request:", error)
    return { success: false, message: error.message || "Failed to submit leave request." }
  }
}

export async function encashPaidLeavesDue(employeeId: string, daysToEncash: number) {
  await requireHROrAdmin();
  try {
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })
    if (!employee) throw new Error("Employee not found")
    if (daysToEncash <= 0) throw new Error("Days to encash must be greater than 0")
    if ((employee.paidLeavesDue || 0) < daysToEncash) {
      throw new Error(`Insufficient paid leaves due. Available: ${employee.paidLeavesDue || 0} days.`)
    }

    const newPaidLeavesDue = (employee.paidLeavesDue || 0) - daysToEncash

    await prisma.$transaction([
      prisma.employee.update({
        where: { id: employeeId },
        data: { paidLeavesDue: newPaidLeavesDue }
      }),
      prisma.employeeAuditLog.create({
        data: {
          employeeId,
          action: "LEAVE_ENCASHED",
          category: "LEAVE",
          title: `Encashed ${daysToEncash} Days Paid Leave`,
          details: `Encashed ${daysToEncash} days from Paid Leaves Due bucket. Remaining accumulated balance: ${newPaidLeavesDue} days.`,
          performedBy: "System HR"
        }
      })
    ])

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${employeeId}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error encashing paid leaves due:", error)
    return { success: false, message: error.message || "Failed to encash paid leaves." }
  }
}

export async function processAnnualLeaveRollover(employeeId: string) {
  await requireHROrAdmin();
  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: { leaveRequests: true }
    })
    if (!employee) throw new Error("Employee not found")

    const approvedAnnual = employee.leaveRequests
      ?.filter((r: any) => r.type === "Annual Leave" && r.status === "APPROVED")
      .reduce((sum: number, r: any) => sum + r.days, 0) || 0

    const unusedAnnual = Math.max(0, employee.maxAnnualLeave - approvedAnnual)
    const newPaidLeavesDue = (employee.paidLeavesDue || 0) + unusedAnnual

    await prisma.$transaction([
      prisma.employee.update({
        where: { id: employeeId },
        data: {
          paidLeavesDue: newPaidLeavesDue,
          leaveBalance: employee.maxAnnualLeave
        }
      }),
      prisma.employeeAuditLog.create({
        data: {
          employeeId,
          action: "ANNIVERSARY_ROLLOVER",
          category: "LEAVE",
          title: `Anniversary Leave Rollover Processed`,
          details: `Rolled over ${unusedAnnual} unused annual leave days to Paid Leaves Due. New accumulated balance: ${newPaidLeavesDue} days.`,
          performedBy: "System HR"
        }
      })
    ])

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${employeeId}`)
    return { success: true, rolledOverDays: unusedAnnual, newPaidLeavesDue }
  } catch (error: any) {
    console.error("Error processing annual leave rollover:", error)
    return { success: false, message: error.message || "Failed to process anniversary rollover." }
  }
}

export async function approveLeaveRequest(id: string, managerSignature: string, managerName?: string) {
  await requireHROrAdmin();

  try {
    if (!managerSignature) throw new Error("Manager signature is required for approval");

    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true }
    })

    if (!leaveRequest) throw new Error("Leave request not found")
    if (leaveRequest.status === "APPROVED") throw new Error("Leave request already approved")

    const type = leaveRequest.type || "Annual Leave"
    let updateEmployeeData: any = {}

    // Deduct leave balance only if it's Annual Leave, since leaveBalance field is specifically for Annual Leave
    if (type === "Annual Leave") {
      const newBalance = Math.max(0, leaveRequest.employee.leaveBalance - leaveRequest.days)
      updateEmployeeData = { leaveBalance: newBalance }
    }

    await prisma.$transaction([
      prisma.leaveRequest.update({
        where: { id },
        data: { 
          status: "APPROVED", 
          managerSignature,
          ...(managerName ? { managerName } : {})
        }
      }),
      ...(Object.keys(updateEmployeeData).length > 0 ? [
        prisma.employee.update({
          where: { id: leaveRequest.employeeId },
          data: updateEmployeeData
        })
      ] : []),
      prisma.employeeAuditLog.create({
        data: {
          employeeId: leaveRequest.employeeId,
          action: "LEAVE_APPROVED",
          category: "LEAVE",
          title: `Leave Request Approved (${leaveRequest.referenceNumber || leaveRequest.type})`,
          details: `Approved ${leaveRequest.type} of ${leaveRequest.days} days by ${managerName || "Management"}.`,
          performedBy: managerName || "Management"
        }
      })
    ])

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${leaveRequest.employeeId}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error approving leave request:", error)
    return { success: false, message: error.message || "Failed to approve leave request." }
  }
}

export async function rejectLeaveRequest(
  id: string,
  managerSignature?: string | null,
  managerName?: string | null
) {
  await requireHROrAdmin();

  try {
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true }
    })

    if (!leaveRequest) throw new Error("Leave request not found")

    const updateData: any = {
      status: "REJECTED"
    }
    if (managerSignature) updateData.managerSignature = managerSignature
    if (managerName) updateData.managerName = managerName

    await prisma.$transaction([
      prisma.leaveRequest.update({
        where: { id },
        data: updateData
      }),
      prisma.employeeAuditLog.create({
        data: {
          employeeId: leaveRequest.employeeId,
          action: "LEAVE_REJECTED",
          category: "LEAVE",
          title: `Leave Request Rejected (${leaveRequest.referenceNumber || leaveRequest.type})`,
          details: `Rejected ${leaveRequest.type} of ${leaveRequest.days} days by ${managerName || "Management"}.`,
          performedBy: managerName || "Management"
        }
      })
    ])

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${leaveRequest.employeeId}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error rejecting leave request:", error)
    return { success: false, message: error.message || "Failed to reject leave request." }
  }
}

export async function deleteLeaveRequest(id: string) {
  await requireHROrAdmin();

  try {
    const leaveRequest = await prisma.leaveRequest.findUnique({
      where: { id },
      include: { employee: true }
    })

    if (!leaveRequest) throw new Error("Leave request not found")

    const employeeId = leaveRequest.employeeId

    const dbOperations: any[] = [
      prisma.leaveRequest.delete({
        where: { id }
      }),
      prisma.employeeAuditLog.create({
        data: {
          employeeId,
          action: "LEAVE_DELETED",
          category: "LEAVE",
          title: `Deleted Leave Request (${leaveRequest.referenceNumber || leaveRequest.type})`,
          details: `Deleted ${leaveRequest.status} ${leaveRequest.type} of ${leaveRequest.days} days.`,
          performedBy: "System HR"
        }
      })
    ]

    if (leaveRequest.status === "APPROVED" && (leaveRequest.type === "Annual Leave" || !leaveRequest.type)) {
      const restoredBalance = (leaveRequest.employee.leaveBalance || 0) + leaveRequest.days
      dbOperations.push(
        prisma.employee.update({
          where: { id: employeeId },
          data: { leaveBalance: restoredBalance }
        })
      )
    }

    await prisma.$transaction(dbOperations)

    revalidatePath("/dashboard/hr")
    revalidatePath(`/dashboard/hr/${employeeId}`)
    return { success: true }
  } catch (error: any) {
    console.error("Error deleting leave request:", error)
    return { success: false, message: error.message || "Failed to delete leave request." }
  }
}

// ==========================================
// EMPLOYEE SELF-SERVICE PORTAL ACTIONS
// ==========================================

export async function getEmployeePortalData(targetEmployeeId?: string) {
  const session = await requireEmployee();
  
  // If targetEmployeeId provided, verify caller is HR or ADMIN, otherwise force caller's own employeeId
  let employeeId = session.user?.employeeId || session.user?.id;
  if (targetEmployeeId && (session.user?.role === "ADMIN" || session.user?.role === "HR")) {
    employeeId = targetEmployeeId;
  }

  if (!employeeId) {
    return { success: false, message: "No employee profile associated with this account." };
  }

  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        leaveRequests: {
          orderBy: { createdAt: "desc" }
        },
        assets: true,
        allowances: true
      }
    });

    if (!employee) {
      return { success: false, message: "Employee record not found." };
    }

    // Dynamic UAE Labor Law Article 29 compliant accrual, 6-month probation lock & 2-year sunset
    const accrual = calculateEmployeeLeaveAccrual(employee);

    // Calculate approved leave counts (Sick Leave resets yearly from joiningDate anniversary)
    const approvedLeaves = employee.leaveRequests.filter(l => l.status === "APPROVED");
    const now = new Date();
    const joinDate = employee.joiningDate ? new Date(employee.joiningDate) : new Date(now.getFullYear(), 0, 1);
    let sickYearStart = new Date(now.getFullYear(), joinDate.getMonth(), joinDate.getDate());
    if (sickYearStart > now) {
      sickYearStart = new Date(now.getFullYear() - 1, joinDate.getMonth(), joinDate.getDate());
    }
    const sickEntitlement = Math.max(45, employee.maxSickLeave || 45);

    const usedAnnual = approvedLeaves
      .filter(l => l.type === "Annual Leave")
      .reduce((sum, l) => sum + (Number(l.days) || 0), 0);
    const usedSick = approvedLeaves
      .filter(l => l.type === "Sick Leave" && new Date(l.startDate) >= sickYearStart)
      .reduce((sum, l) => sum + (Number(l.days) || 0), 0);
    const usedUnpaid = approvedLeaves
      .filter(l => (l.type === "Unpaid Leave" || l.isUnpaid) && !(l.type === "Warning"))
      .reduce((sum, l) => sum + (Number(l.days) || 0), 0);
    const warningLeaves = approvedLeaves
      .filter(l => l.isMandatory || l.origin === "HR_MANDATORY" || l.type === "Warning");
    const warningLeaveDays = warningLeaves.length;

    const balances = {
      carriedOver: accrual.carriedOver,
      baseAnnual: accrual.currentYearAccrued,
      totalAvailableAnnual: accrual.grossAvailable,
      usedAnnual: accrual.usedAnnual,
      usedSick,
      usedUnpaid,
      warningLeaveDays,
      sickEntitlement,
      remainingSick: Math.max(0, sickEntitlement - usedSick),
      remainingAnnual: accrual.netAvailable,
      accruedTotalToDate: accrual.accruedTotalToDate,
      completedMonths: accrual.completedMonths,
      tenureYear: accrual.tenureYear,
      isProbationLocked: accrual.isProbationLocked,
      monthsUntilProbationUnlock: accrual.monthsUntilProbationUnlock,
      expiredLeaveDays: accrual.expiredLeaveDays,
      maxCeiling: 60
    };

    return {
      success: true,
      employee: {
        id: employee.id,
        name: employee.name,
        lastName: employee.lastName,
        employeeCode: employee.employeeCode,
        internalId: employee.internalId,
        designation: employee.designation,
        department: employee.department,
        company: employee.company,
        location: employee.location,
        joiningDate: employee.joiningDate,
        personalEmail: employee.personalEmail,
        personalPhone: employee.personalPhone,
        emergencyContactDetails: employee.emergencyContactDetails,
        eid: employee.eid,
        eidFileId: employee.eidFileId,
        eidExpiryDate: employee.eidExpiryDate,
        visaNumber: employee.visaNumber,
        visaExpiryDate: employee.visaExpiryDate,
        passportId: employee.passportId,
        passportExpiryDate: employee.passportExpiryDate,
        labourCardId: employee.labourCardId,
        labourCardExpiryDate: employee.labourCardExpiryDate,
        insuranceDetails: employee.insuranceDetails,
        insuranceExpiryDate: employee.insuranceExpiryDate,
        insuranceFileId: employee.insuranceFileId,
        contractFileId: employee.contractFileId,
        contractExpiryDate: employee.contractExpiryDate,
        photoFileId: employee.photoFileId,
        gender: employee.gender,
        country: employee.country
      },
      balances,
      leaveRequests: employee.leaveRequests
    };
  } catch (error: any) {
    console.error("Error fetching employee portal data:", error);
    return { success: false, message: error.message || "Failed to load portal data." };
  }
}

export async function submitEmployeeLeaveRequest(data: {
  type: string;
  startDate: string;
  endDate: string;
  days: number;
  reason: string;
  signatureUrl: string;
  emergencyContact?: string;
}) {
  const session = await requireEmployee();
  const employeeId = session.user?.employeeId || session.user?.id;

  if (!employeeId) {
    return { success: false, message: "Unauthorized employee session." };
  }

  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        leaveRequests: {
          where: { status: "APPROVED" }
        }
      }
    });

    if (!employee) {
      return { success: false, message: "Employee profile not found." };
    }

    if (data.days < 0.5) {
      return { success: false, message: "Leave duration must be at least 0.5 day (half day)." };
    }

    // Dynamic UAE Labor Law Accrual Check for Annual Leave
    if (data.type === "Annual Leave") {
      const accrual = calculateEmployeeLeaveAccrual(employee);

      if (accrual.isProbationLocked) {
        return {
          success: false,
          message: `Under UAE Labor Law and Company Policy, annual leave is locked during the first 6 months of probation. You have accrued ${accrual.accruedTotalToDate} days so far, which will unlock in ${accrual.monthsUntilProbationUnlock} month(s). For urgent matters, please apply for Permission or contact HR.`
        };
      }

      if (data.days > accrual.netAvailable) {
        return {
          success: false,
          message: `Insufficient accrued leave balance. You requested ${data.days} days, but only have ${accrual.netAvailable} days available (Accrued: ${accrual.currentYearAccrued} + Carried over: ${accrual.carriedOver}).`
        };
      }
    }

    const referenceNumber = `LR-${Date.now().toString().slice(-6)}`;

    const newRequest = await prisma.$transaction(async (tx) => {
      const leave = await tx.leaveRequest.create({
        data: {
          employeeId,
          type: data.type,
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          days: Number(data.days),
          reason: data.reason,
          signature: data.signatureUrl,
          status: "PENDING",
          origin: "EMPLOYEE",
          isMandatory: false,
          isUnpaid: data.type === "Unpaid Leave",
          referenceNumber
        }
      });

      await tx.employeeAuditLog.create({
        data: {
          employeeId,
          action: "LEAVE_APPLIED",
          category: "LEAVE",
          title: `Applied for ${data.type} (${referenceNumber})`,
          details: `Requested ${data.days} days from ${new Date(data.startDate).toLocaleDateString()} to ${new Date(data.endDate).toLocaleDateString()}. Reason: ${data.reason}`,
          performedBy: `${employee.name} ${employee.lastName || ""}`.trim()
        }
      });

      return leave;
    });

    revalidatePath("/emp");
    revalidatePath("/dashboard/hr");
    revalidatePath(`/dashboard/hr/${employeeId}`);

    return { success: true, leaveRequest: newRequest };
  } catch (error: any) {
    console.error("Error submitting employee leave request:", error);
    return { success: false, message: error.message || "Failed to submit leave application." };
  }
}

export async function cancelEmployeeLeaveRequest(leaveId: string) {
  const session = await requireEmployee();
  const employeeId = session.user?.employeeId || session.user?.id;

  try {
    const leave = await prisma.leaveRequest.findUnique({
      where: { id: leaveId }
    });

    if (!leave) {
      return { success: false, message: "Leave request not found." };
    }

    // Verify ownership
    if (leave.employeeId !== employeeId && session.user?.role !== "ADMIN" && session.user?.role !== "HR") {
      return { success: false, message: "Unauthorized to cancel this request." };
    }

    // Lockout check: Disciplinary/Mandatory leave imposed by HR cannot be cancelled
    if (leave.isMandatory || leave.origin === "HR_MANDATORY") {
      return {
        success: false,
        message: "This is a mandatory administrative action imposed by HR and cannot be modified or cancelled."
      };
    }

    if (leave.status !== "PENDING") {
      return {
        success: false,
        message: `Cannot cancel a leave request with status '${leave.status}'. Please contact HR.`
      };
    }

    await prisma.$transaction([
      prisma.leaveRequest.delete({
        where: { id: leaveId }
      }),
      prisma.employeeAuditLog.create({
        data: {
          employeeId: leave.employeeId,
          action: "LEAVE_CANCELLED",
          category: "LEAVE",
          title: `Cancelled Leave Application (${leave.referenceNumber || leave.type})`,
          details: `Cancelled pending ${leave.type} of ${leave.days} days.`,
          performedBy: session.user?.name || "Employee"
        }
      })
    ]);

    revalidatePath("/emp");
    revalidatePath("/dashboard/hr");
    return { success: true };
  } catch (error: any) {
    console.error("Error cancelling leave request:", error);
    return { success: false, message: error.message || "Failed to cancel request." };
  }
}

// ==========================================
// HR DISCIPLINARY / MANDATORY LEAVE ACTIONS
// ==========================================

export async function imposeMandatoryLeave(employeeId: string, data: {
  startDate: string;
  endDate: string;
  days?: number;
  violationCategory?: string;
  reason: string;
  disciplinaryAction?: string;
  warningNotice: string;
  employeeSignature?: string | null;
  managerName?: string;
  managerSignature?: string;
}) {
  const session = await requireHROrAdmin();

  try {
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId }
    });

    if (!employee) {
      return { success: false, message: "Employee not found." };
    }

    const referenceNumber = `HR-DISC-${Date.now().toString().slice(-6)}`;
    const managerName = data.managerName?.trim() || "Raphael Constantine";
    const managerSignature = data.managerSignature || "/signatures/Raphael_Constantine.png";

    const leave = await prisma.$transaction(async (tx) => {
      // 1. Create warning record (purely warning — no automatic payroll deduction)
      const newLeave = await tx.leaveRequest.create({
        data: {
          employeeId,
          type: "Warning",
          startDate: new Date(data.startDate),
          endDate: new Date(data.endDate),
          days: 1,
          violationCategory: data.violationCategory || "Other",
          reason: data.reason,
          disciplinaryAction: data.disciplinaryAction || "Written Warning",
          warningNotice: data.warningNotice,
          status: "APPROVED",
          origin: "HR_MANDATORY",
          isMandatory: true,
          isUnpaid: false,
          referenceNumber,
          employeeSignature: data.employeeSignature || null,
          managerName,
          managerSignature,
        }
      });

      // 2. Log official disciplinary warning audit entry
      await tx.employeeAuditLog.create({
        data: {
          employeeId,
          action: "WARNING_ISSUED",
          category: "DISCIPLINARY",
          title: `Formal Warning Issued (${referenceNumber})`,
          details: `HR issued ${data.disciplinaryAction || "Written Warning"} for ${data.violationCategory || "Violation"} (Incident: ${new Date(data.startDate).toLocaleDateString()}, Issued: ${new Date(data.endDate).toLocaleDateString()}). Violation: ${data.reason}. Action Details: ${data.warningNotice}. Endorsed by: ${managerName}`,
          performedBy: managerName || session.user?.name || "HR Manager"
        }
      });

      return newLeave;
    });

    revalidatePath("/emp");
    revalidatePath("/dashboard/hr");
    revalidatePath(`/dashboard/hr/${employeeId}`);

    return { success: true, leaveRequest: leave };
  } catch (error: any) {
    console.error("Error issuing warning:", error);
    return { success: false, message: error.message || "Failed to issue warning." };
  }
}

export const issueEmployeeWarning = imposeMandatoryLeave;

export async function terminateEmployeeContract(employeeId: string, reason?: string) {
  const session = await requireHROrAdmin();
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.update({
        where: { id: employeeId },
        data: {
          status: "DEACTIVATED",
          deactivatedAt: new Date(),
          deactivationReason: reason?.trim() || "Contract terminated",
        },
      });
      await tx.employeeAuditLog.create({
        data: {
          employeeId,
          action: "CONTRACT_TERMINATED",
          category: "STATUS",
          title: "Employment Contract Terminated",
          details: `Employee status changed to DEACTIVATED. Reason: ${reason?.trim() || "Contract terminated"}`,
          performedBy: session.user?.name || session.user?.email || "HR Manager",
        },
      });
      return emp;
    });

    revalidatePath("/dashboard/hr");
    revalidatePath(`/dashboard/hr/${employeeId}`);
    return { success: true, employee: updated };
  } catch (error: any) {
    console.error("Error terminating contract:", error);
    return { success: false, message: error.message || "Failed to terminate contract." };
  }
}

export async function reactivateEmployeeContract(employeeId: string) {
  const session = await requireHROrAdmin();
  try {
    const updated = await prisma.$transaction(async (tx) => {
      const emp = await tx.employee.update({
        where: { id: employeeId },
        data: {
          status: "ACTIVE",
          deactivatedAt: null,
          deactivationReason: null,
        },
      });
      await tx.employeeAuditLog.create({
        data: {
          employeeId,
          action: "CONTRACT_REACTIVATED",
          category: "STATUS",
          title: "Employee Reactivated",
          details: "Employee status restored to ACTIVE.",
          performedBy: session.user?.name || session.user?.email || "HR Manager",
        },
      });
      return emp;
    });

    revalidatePath("/dashboard/hr");
    revalidatePath(`/dashboard/hr/${employeeId}`);
    return { success: true, employee: updated };
  } catch (error: any) {
    console.error("Error reactivating employee:", error);
    return { success: false, message: error.message || "Failed to reactivate employee." };
  }
}

