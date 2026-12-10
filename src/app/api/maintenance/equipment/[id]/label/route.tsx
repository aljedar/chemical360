export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { renderToBuffer } from "@react-pdf/renderer"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { EquipmentLabelPdf } from "@/components/maintenance/equipment-label-pdf"

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const eq = await prisma.equipment.findUnique({ where: { id: params.id } })
    if (!eq) {
      return NextResponse.json({ error: "Equipment not found" }, { status: 404 })
    }

    const pdfBuffer = await renderToBuffer(
      <EquipmentLabelPdf
        equipmentId={eq.equipmentId}
        brand={eq.brand}
        modelName={eq.modelName}
        location={eq.location}
        registrationDate={eq.registrationDate}
        nextInspectionDate={eq.nextInspectionDate}
        nextCalibrationDate={eq.nextCalibrationDate}
      />
    )

    const safeFileName = eq.equipmentId.replace(/[^a-zA-Z0-9_-]/g, "_")
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="LABEL_${safeFileName}.pdf"`,
      },
    })
  } catch (error: any) {
    console.error("Equipment label PDF error:", error)
    return NextResponse.json({ error: "Failed to generate label PDF" }, { status: 500 })
  }
}
