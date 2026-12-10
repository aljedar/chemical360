"use server"

import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { revalidatePath } from "next/cache"

export type ScheduleFrequency =
  | "WEEKLY"
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMESTERLY"
  | "ANNUALLY"
  | "CUSTOM"
  | "NA"

export type CustomUnit = "DAYS" | "WEEKS" | "MONTHS" | "YEARS"

export type ScheduleHealth = "ON_SCHEDULE" | "DUE_SOON" | "OVERDUE" | "NA"

function addInterval(
  baseDate: Date,
  frequency: string,
  customValue?: number | null,
  customUnit?: string | null
): Date | null {
  if (!frequency || frequency === "NA") return null
  const next = new Date(baseDate)

  switch (frequency) {
    case "WEEKLY":
      next.setDate(next.getDate() + 7)
      return next
    case "MONTHLY":
      next.setMonth(next.getMonth() + 1)
      return next
    case "QUARTERLY":
      next.setMonth(next.getMonth() + 3)
      return next
    case "SEMESTERLY":
      next.setMonth(next.getMonth() + 6)
      return next
    case "ANNUALLY":
      next.setFullYear(next.getFullYear() + 1)
      return next
    case "CUSTOM": {
      const val = Number(customValue || 0)
      if (val <= 0) return null
      switch (customUnit) {
        case "DAYS":
          next.setDate(next.getDate() + val)
          return next
        case "WEEKS":
          next.setDate(next.getDate() + val * 7)
          return next
        case "MONTHS":
          next.setMonth(next.getMonth() + val)
          return next
        case "YEARS":
          next.setFullYear(next.getFullYear() + val)
          return next
        default:
          next.setDate(next.getDate() + val)
          return next
      }
    }
    default:
      return null
  }
}

function getScheduleHealth(nextDate: Date | null, status: string): ScheduleHealth {
  if (status === "DISPOSED" || !nextDate) return "NA"
  const now = new Date()
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dueDay = new Date(nextDate.getFullYear(), nextDate.getMonth(), nextDate.getDate())

  if (dueDay < todayStart) return "OVERDUE"
  const soonLimit = new Date(todayStart)
  soonLimit.setDate(soonLimit.getDate() + 30)
  if (dueDay <= soonLimit) return "DUE_SOON"
  return "ON_SCHEDULE"
}

async function requireSession() {
  const session = await getServerSession(authOptions)
  if (!session?.user) {
    throw new Error("Unauthorized")
  }
  return session
}

export async function getMaintenanceDashboardData() {
  await requireSession()

  const [equipments, records, itemMasters, employees, purchaseOrders, jobOrders, minItems] =
    await Promise.all([
      prisma.equipment.findMany({
        include: {
          itemMaster: {
            select: {
              id: true,
              itemCode: true,
              description: true,
              category: true,
              type: true,
              unit: true,
              pdfUrl: true,
            },
          },
          responsible: {
            select: { id: true, name: true, lastName: true, employeeCode: true },
          },
          purchaseOrder: {
            select: { id: true, poNumber: true },
          },
        },
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.maintenanceRecord.findMany({
        include: {
          jobOrder: { select: { id: true, jobOrderNumber: true } },
          equipments: {
            include: {
              equipment: {
                select: {
                  id: true,
                  equipmentId: true,
                  brand: true,
                  modelName: true,
                  location: true,
                  status: true,
                  itemMaster: { select: { itemCode: true, description: true } },
                },
              },
            },
          },
        },
        orderBy: [{ createdAt: "desc" }],
      }),
      prisma.itemMaster.findMany({
        where: { isDeleted: false },
        select: {
          id: true,
          itemCode: true,
          description: true,
          category: true,
          type: true,
          unit: true,
          pdfUrl: true,
        },
        orderBy: { itemCode: "asc" },
      }),
      prisma.employee.findMany({
        select: { id: true, name: true, lastName: true, employeeCode: true, department: true },
        orderBy: { name: "asc" },
      }),
      prisma.purchaseOrder.findMany({
        select: { id: true, poNumber: true, items: { select: { itemMasterId: true } } },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.jobOrder.findMany({
        select: { id: true, jobOrderNumber: true, status: true },
        orderBy: { jobOrderNumber: "desc" },
        take: 100,
      }),
      prisma.mINItem.findMany({
        select: { itemId: true, min: { select: { minNumber: true } } },
        orderBy: { min: { date: "desc" } },
      }),
    ])

  const minByItemId: Record<string, string> = {}
  for (const mi of minItems) {
    if (!minByItemId[mi.itemId]) {
      minByItemId[mi.itemId] = mi.min.minNumber
    }
  }

  const enrichedEquipments = equipments.map((eq) => ({
    ...eq,
    inspectionHealth: getScheduleHealth(eq.nextInspectionDate, eq.status),
    calibrationHealth: getScheduleHealth(eq.nextCalibrationDate, eq.status),
  }))

  let operational = 0
  let underMaintenance = 0
  let outOfService = 0
  let disposed = 0
  let dueSoon = 0
  let overdue = 0

  for (const eq of enrichedEquipments) {
    if (eq.status === "OPERATIONAL") operational++
    else if (eq.status === "UNDER_MAINTENANCE") underMaintenance++
    else if (eq.status === "OUT_OF_SERVICE") outOfService++
    else if (eq.status === "DISPOSED") disposed++

    if (eq.status !== "DISPOSED") {
      if (eq.inspectionHealth === "OVERDUE" || eq.calibrationHealth === "OVERDUE") {
        overdue++
      } else if (eq.inspectionHealth === "DUE_SOON" || eq.calibrationHealth === "DUE_SOON") {
        dueSoon++
      }
    }
  }

  return {
    kpis: {
      totalRegistered: enrichedEquipments.length,
      operational,
      underMaintenance,
      outOfService,
      disposed,
      dueSoon,
      overdue,
    },
    equipments: enrichedEquipments,
    maintenanceRecords: records.filter((r) => r.recordCategory === "MAINTENANCE"),
    calibrationRecords: records.filter((r) => r.recordCategory === "CALIBRATION"),
    itemMasters: itemMasters.map((im) => ({
      ...im,
      latestMinNumber: minByItemId[im.id] || null,
    })),
    employees,
    purchaseOrders,
    jobOrders,
  }
}

export async function getEquipmentProfile(id: string) {
  await requireSession()

  const equipment = await prisma.equipment.findUnique({
    where: { id },
    include: {
      itemMaster: true,
      responsible: {
        select: { id: true, name: true, lastName: true, employeeCode: true, department: true },
      },
      purchaseOrder: {
        select: { id: true, poNumber: true },
      },
      maintenanceItems: {
        include: {
          maintenanceRecord: {
            include: {
              jobOrder: { select: { id: true, jobOrderNumber: true } },
              equipments: {
                include: {
                  equipment: { select: { id: true, equipmentId: true } },
                },
              },
            },
          },
        },
        orderBy: { maintenanceRecord: { createdAt: "desc" } },
      },
    },
  })

  if (!equipment) return null

  return {
    ...equipment,
    inspectionHealth: getScheduleHealth(equipment.nextInspectionDate, equipment.status),
    calibrationHealth: getScheduleHealth(equipment.nextCalibrationDate, equipment.status),
    records: equipment.maintenanceItems.map((mi) => mi.maintenanceRecord),
  }
}

export async function registerEquipment(input: {
  itemMasterId: string
  brand: string
  modelName: string
  equipmentType?: string
  location: string
  responsibleId: string
  purchaseOrderId?: string | null
  minReference?: string | null
  registrationDate?: string | null
  inspectionFrequency: ScheduleFrequency
  inspectionCustomValue?: number | null
  inspectionCustomUnit?: CustomUnit | null
  calibrationFrequency: ScheduleFrequency
  calibrationCustomValue?: number | null
  calibrationCustomUnit?: CustomUnit | null
  additionalNotes?: string | null
}) {
  await requireSession()

  if (!input.itemMasterId || !input.brand?.trim() || !input.modelName?.trim() || !input.location || !input.responsibleId) {
    return { success: false, error: "Please complete all mandatory equipment fields." }
  }

  const regDate = input.registrationDate ? new Date(input.registrationDate) : new Date()
  const nextInspectionDate = addInterval(
    regDate,
    input.inspectionFrequency,
    input.inspectionCustomValue,
    input.inspectionCustomUnit
  )
  const nextCalibrationDate = addInterval(
    regDate,
    input.calibrationFrequency,
    input.calibrationCustomValue,
    input.calibrationCustomUnit
  )

  const created = await prisma.$transaction(async (tx) => {
    const item = await tx.itemMaster.findUnique({ where: { id: input.itemMasterId } })
    if (!item) throw new Error("Selected Item Master record not found.")

    const latest = await tx.equipment.findFirst({
      where: { itemMasterId: item.id },
      orderBy: { sequenceNumber: "desc" },
      select: { sequenceNumber: true },
    })

    const seq = (latest?.sequenceNumber || 0) + 1
    const equipmentId = `${item.itemCode}/ID/${String(seq).padStart(3, "0")}`

    return tx.equipment.create({
      data: {
        equipmentId,
        sequenceNumber: seq,
        itemMasterId: item.id,
        brand: input.brand.trim(),
        modelName: input.modelName.trim(),
        equipmentType: input.equipmentType?.trim() || item.category || "Machinery",
        location: input.location,
        responsibleId: input.responsibleId,
        purchaseOrderId: input.purchaseOrderId || null,
        minReference: input.minReference || null,
        registrationDate: regDate,
        status: "OPERATIONAL",
        inspectionFrequency: input.inspectionFrequency,
        inspectionCustomValue: input.inspectionCustomValue || null,
        inspectionCustomUnit: input.inspectionCustomUnit || null,
        nextInspectionDate,
        calibrationFrequency: input.calibrationFrequency,
        calibrationCustomValue: input.calibrationCustomValue || null,
        calibrationCustomUnit: input.calibrationCustomUnit || null,
        nextCalibrationDate,
        additionalNotes: input.additionalNotes?.trim() || null,
      },
    })
  })

  revalidatePath("/dashboard/maintenance")
  return { success: true, equipment: created }
}

export async function createMaintenanceRecord(input: {
  equipmentIds: string[]
  recordCategory: "MAINTENANCE" | "CALIBRATION"
  type: "PREVENTIVE" | "CORRECTIVE"
  source: "INTERNAL" | "EXTERNAL"
  jobOrderId?: string | null
  reportText?: string | null
  actualDate?: string | null
}) {
  const session = await requireSession()
  const userName = (session.user as any)?.name || (session.user as any)?.email || "User"

  if (!input.equipmentIds || input.equipmentIds.length === 0) {
    return { success: false, error: "Select at least one Equipment ID." }
  }

  try {
    const record = await prisma.$transaction(async (tx) => {
      const selected = await tx.equipment.findMany({
        where: { id: { in: input.equipmentIds } },
        include: { itemMaster: { select: { id: true, itemCode: true } } },
        orderBy: { sequenceNumber: "asc" },
      })

      if (selected.length !== input.equipmentIds.length) {
        throw new Error("One or more selected equipment items were not found.")
      }

      if (selected.some((eq) => eq.status === "DISPOSED")) {
        throw new Error("Cannot create a maintenance or calibration record for disposed equipment.")
      }

      const distinctItemMasterIds = new Set(selected.map((eq) => eq.itemMasterId))
      if (distinctItemMasterIds.size > 1) {
        throw new Error("Grouping is only allowed for equipment sharing the SAME Item Master code.")
      }

      const primary = selected[0]
      const prefix =
        input.recordCategory === "CALIBRATION"
          ? "CAL"
          : input.type === "CORRECTIVE"
          ? "COR"
          : "PRV"

      const shortEquipId = primary.equipmentId.replace(/^EQP-/, "")
      const numberPrefix = `MR-${prefix}-${shortEquipId}-`

      const existingCount = await tx.maintenanceRecord.count({
        where: { recordNumber: { startsWith: numberPrefix } },
      })
      const recordNumber = `${numberPrefix}${String(existingCount + 1).padStart(3, "0")}`

      const createdRecord = await tx.maintenanceRecord.create({
        data: {
          recordNumber,
          recordCategory: input.recordCategory,
          type: input.type,
          source: input.source,
          status: "DRAFT",
          reportText: input.reportText?.trim() || "",
          actualDate: input.actualDate ? new Date(input.actualDate) : new Date(),
          jobOrderId: input.jobOrderId || null,
          createdBy: userName,
          equipments: {
            create: selected.map((eq) => ({ equipmentId: eq.id })),
          },
        },
        include: {
          equipments: { include: { equipment: true } },
        },
      })

      // Automatically set selected equipment status to UNDER_MAINTENANCE while draft is open
      await tx.equipment.updateMany({
        where: { id: { in: selected.map((s) => s.id) } },
        data: { status: "UNDER_MAINTENANCE" },
      })

      return createdRecord
    })

    revalidatePath("/dashboard/maintenance")
    return { success: true, record }
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to create maintenance record." }
  }
}

export async function saveMaintenanceDraft(input: {
  recordId: string
  reportText: string
  result?: "SATISFACTORY" | "UNSATISFACTORY" | null
  actualDate?: string | null
  jobOrderId?: string | null
}) {
  await requireSession()

  const existing = await prisma.maintenanceRecord.findUnique({ where: { id: input.recordId } })
  if (!existing) return { success: false, error: "Record not found." }
  if (existing.status !== "DRAFT") {
    return { success: false, error: "Approved records cannot be edited." }
  }

  const updated = await prisma.maintenanceRecord.update({
    where: { id: input.recordId },
    data: {
      reportText: input.reportText,
      result: input.result || null,
      actualDate: input.actualDate ? new Date(input.actualDate) : existing.actualDate,
      jobOrderId: input.jobOrderId || null,
    },
  })

  revalidatePath("/dashboard/maintenance")
  return { success: true, record: updated }
}

export async function approveMaintenanceRecord(input: {
  recordId: string
  reportText: string
  result: "SATISFACTORY" | "UNSATISFACTORY"
  actualDate: string
  jobOrderId?: string | null
}) {
  const session = await requireSession()
  const approver = (session.user as any)?.name || (session.user as any)?.email || "User"

  if (!input.result) {
    return { success: false, error: "Please select Satisfactory or Unsatisfactory before approving." }
  }

  try {
    const approved = await prisma.$transaction(async (tx) => {
      const record = await tx.maintenanceRecord.findUnique({
        where: { id: input.recordId },
        include: { equipments: { include: { equipment: true } } },
      })

      if (!record) throw new Error("Record not found.")
      if (record.status !== "DRAFT") throw new Error("This record is already approved.")

      const actualCompletionDate = input.actualDate ? new Date(input.actualDate) : new Date()
      const newStatus = input.result === "SATISFACTORY" ? "OPERATIONAL" : "OUT_OF_SERVICE"

      const updatedRecord = await tx.maintenanceRecord.update({
        where: { id: record.id },
        data: {
          status: "APPROVED",
          reportText: input.reportText,
          result: input.result,
          actualDate: actualCompletionDate,
          jobOrderId: input.jobOrderId || null,
          approvedBy: approver,
          approvedAt: new Date(),
        },
      })

      for (const link of record.equipments) {
        const eq = link.equipment
        if (eq.status === "DISPOSED") continue

        const updateData: any = { status: newStatus }

        // Recalculate next scheduled date from actual completion date
        if (record.recordCategory === "CALIBRATION") {
          updateData.nextCalibrationDate = addInterval(
            actualCompletionDate,
            eq.calibrationFrequency,
            eq.calibrationCustomValue,
            eq.calibrationCustomUnit
          )
        } else if (record.type === "PREVENTIVE") {
          updateData.nextInspectionDate = addInterval(
            actualCompletionDate,
            eq.inspectionFrequency,
            eq.inspectionCustomValue,
            eq.inspectionCustomUnit
          )
        }

        await tx.equipment.update({
          where: { id: eq.id },
          data: updateData,
        })
      }

      return updatedRecord
    })

    revalidatePath("/dashboard/maintenance")
    return { success: true, record: approved }
  } catch (err: any) {
    return { success: false, error: err.message || "Failed to approve record." }
  }
}

export async function disposeEquipment(id: string, reason: string) {
  const session = await requireSession()
  const userName = (session.user as any)?.name || (session.user as any)?.email || "User"

  if (!reason?.trim()) {
    return { success: false, error: "A disposal note/reason is required." }
  }

  const eq = await prisma.equipment.findUnique({ where: { id } })
  if (!eq) return { success: false, error: "Equipment not found." }
  if (eq.status === "DISPOSED") {
    return { success: false, error: "Equipment is already disposed." }
  }

  const updated = await prisma.equipment.update({
    where: { id },
    data: {
      status: "DISPOSED",
      location: "DISPOSED",
      nextInspectionDate: null,
      nextCalibrationDate: null,
      disposedAt: new Date(),
      disposedBy: userName,
      disposalReason: reason.trim(),
    },
  })

  revalidatePath("/dashboard/maintenance")
  revalidatePath(`/dashboard/maintenance/${id}`)
  return { success: true, equipment: updated }
}
