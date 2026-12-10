export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { renderToBuffer } from "@react-pdf/renderer"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { MaintenanceRecordPdf } from "@/components/maintenance/maintenance-record-pdf"

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const record = await prisma.maintenanceRecord.findUnique({
      where: { id: params.id },
      include: {
        jobOrder: { select: { jobOrderNumber: true } },
        equipments: {
          include: {
            equipment: {
              include: {
                itemMaster: {
                  select: { itemCode: true, description: true, unit: true },
                },
              },
            },
          },
        },
      },
    })

    if (!record) {
      return NextResponse.json({ error: "Maintenance record not found" }, { status: 404 })
    }

    const pdfBuffer = await renderToBuffer(
      <MaintenanceRecordPdf
        data={{
          recordNumber: record.recordNumber,
          recordCategory: record.recordCategory,
          type: record.type,
          source: record.source,
          status: record.status,
          reportText: record.reportText,
          result: record.result,
          actualDate: record.actualDate,
          createdAt: record.createdAt,
          createdBy: record.createdBy,
          approvedBy: record.approvedBy,
          approvedAt: record.approvedAt,
          jobOrderNumber: record.jobOrder?.jobOrderNumber || null,
          equipments: record.equipments.map((link) => ({
            equipmentId: link.equipment.equipmentId,
            brand: link.equipment.brand,
            modelName: link.equipment.modelName,
            equipmentType: link.equipment.equipmentType,
            location: link.equipment.location,
            registrationDate: link.equipment.registrationDate,
            additionalNotes: link.equipment.additionalNotes,
            itemCode: link.equipment.itemMaster.itemCode,
            description: link.equipment.itemMaster.description,
            unit: link.equipment.itemMaster.unit,
          })),
        }}
      />
    )

    const safeFileName = record.recordNumber.replace(/[^a-zA-Z0-9_-]/g, "_")
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${safeFileName}.pdf"`,
      },
    })
  } catch (error: any) {
    console.error("Maintenance PDF error:", error)
    return NextResponse.json({ error: "Failed to generate PDF" }, { status: 500 })
  }
}
