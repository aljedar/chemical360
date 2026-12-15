import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"
import { format } from "date-fns"

const TEAL = "#2C585F"
const DARK = "#1E293B"
const MUTED = "#64748B"
const BORDER = "#CBD5E1"

const styles = StyleSheet.create({
  page: {
    paddingTop: 0,
    paddingBottom: 36,
    paddingHorizontal: 0,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: DARK,
    backgroundColor: "#FFFFFF",
  },
  banner: {
    backgroundColor: TEAL,
    paddingHorizontal: 32,
    paddingVertical: 22,
    color: "#FFFFFF",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  bannerTitle: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  bannerSub: {
    fontSize: 9,
    color: "#E2E8F0",
    marginBottom: 2,
  },
  bannerRight: {
    alignItems: "flex-end",
  },
  body: {
    paddingHorizontal: 32,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: TEAL,
    letterSpacing: 0.5,
    borderBottomWidth: 1.2,
    borderBottomColor: TEAL,
    paddingBottom: 4,
    marginBottom: 10,
    marginTop: 12,
  },
  grid: {
    borderWidth: 0.8,
    borderColor: BORDER,
    borderRadius: 4,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  label: {
    width: "32%",
    fontFamily: "Helvetica-Bold",
    color: MUTED,
    fontSize: 8.5,
  },
  value: {
    width: "68%",
    fontSize: 9.2,
    color: DARK,
  },
  reportBox: {
    borderWidth: 1,
    borderColor: "#94A3B8",
    borderRadius: 4,
    padding: 12,
    minHeight: 110,
    backgroundColor: "#F8FAFC",
    marginTop: 4,
    lineHeight: 1.5,
  },
  footerBlock: {
    marginTop: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderTopWidth: 0.8,
    borderTopColor: BORDER,
    paddingTop: 14,
  },
  resultBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 4,
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
  },
  approvalBox: {
    alignItems: "flex-end",
  },
  approvalTitle: {
    fontSize: 8.5,
    color: MUTED,
    marginBottom: 2,
  },
  approvalName: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: DARK,
  },
  approvalDate: {
    fontSize: 8,
    color: MUTED,
    marginTop: 2,
  },
})

export interface MaintenancePdfData {
  recordNumber: string
  recordCategory: string
  type: string
  source: string
  status: string
  reportText: string | null
  result: string | null
  actualDate: Date | null
  createdAt: Date
  createdBy: string | null
  approvedBy: string | null
  approvedAt: Date | null
  jobOrderNumber: string | null
  equipments: Array<{
    equipmentId: string
    brand: string
    modelName: string
    equipmentType: string
    location: string
    registrationDate: Date
    additionalNotes: string | null
    itemCode: string
    description: string | null
    unit: string | null
  }>
}

export function MaintenanceRecordPdf({ data }: { data: MaintenancePdfData }) {
  const isCalibration = data.recordCategory === "CALIBRATION"
  const title = isCalibration ? "CALIBRATION RECORD" : "MAINTENANCE RECORD"
  const primary = data.equipments[0]
  const equipmentIdsList = data.equipments.map((e) => e.equipmentId).join(", ")
  const displayDate = data.actualDate || data.createdAt

  const resultBg =
    data.result === "SATISFACTORY"
      ? "#DCFCE7"
      : data.result === "UNSATISFACTORY"
      ? "#FEE2E2"
      : "#FEF3C7"
  const resultColor =
    data.result === "SATISFACTORY"
      ? "#166534"
      : data.result === "UNSATISFACTORY"
      ? "#991B1B"
      : "#92400E"

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.banner}>
          <View>
            <Text style={styles.bannerTitle}>{title}</Text>
            <Text style={styles.bannerSub}>
              {isCalibration ? "Calibration" : "Maintenance"} Record N°: {data.recordNumber}
            </Text>
            <Text style={styles.bannerSub}>
              Type: {data.type}   |   Source: {data.source}
            </Text>
          </View>
          <View style={styles.bannerRight}>
            <Text style={[styles.bannerSub, { fontFamily: "Helvetica-Bold", fontSize: 10 }]}>
              ROCKANY CONSTRUCTION CHEMICALS (RCC)
            </Text>
            <Text style={styles.bannerSub}>
              Date: {format(new Date(displayDate), "dd/MM/yyyy")}
            </Text>
            <Text style={styles.bannerSub}>Status: {data.status}</Text>
          </View>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>EQUIPMENT REFERENCE</Text>
          <View style={styles.grid}>
            <View style={styles.row}>
              <Text style={styles.label}>Equipment ID(s):</Text>
              <Text style={[styles.value, { fontFamily: "Helvetica-Bold" }]}>{equipmentIdsList || "N/A"}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Category / Type:</Text>
              <Text style={styles.value}>{primary?.equipmentType || "N/A"}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Description:</Text>
              <Text style={styles.value}>{primary?.description || primary?.modelName || "N/A"}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Brand / Model:</Text>
              <Text style={styles.value}>
                {primary ? `${primary.brand} — ${primary.modelName}` : "N/A"}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Unit:</Text>
              <Text style={styles.value}>{primary?.unit || "SET"}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Registration Date:</Text>
              <Text style={styles.value}>
                {primary?.registrationDate
                  ? format(new Date(primary.registrationDate), "dd/MM/yyyy")
                  : "N/A"}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Location:</Text>
              <Text style={styles.value}>
                {Array.from(new Set(data.equipments.map((e) => e.location))).join(", ") || "N/A"}
              </Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Linked Job Order:</Text>
              <Text style={styles.value}>{data.jobOrderNumber || "None"}</Text>
            </View>
            <View style={[styles.row, styles.lastRow]}>
              <Text style={styles.label}>Additional Information:</Text>
              <Text style={styles.value}>{primary?.additionalNotes || "—"}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>
            {isCalibration ? "CALIBRATION REPORT" : "MAINTENANCE REPORT"}
          </Text>
          <View style={styles.reportBox}>
            <Text>{data.reportText?.trim() || "No report remarks recorded yet."}</Text>
          </View>

          <View style={styles.footerBlock}>
            <View>
              <Text style={{ fontSize: 8.5, color: MUTED, marginBottom: 4 }}>RESULT</Text>
              <View style={[styles.resultBadge, { backgroundColor: resultBg }]}>
                <Text style={{ color: resultColor }}>{data.result || "PENDING REVIEW"}</Text>
              </View>
            </View>

            <View style={styles.approvalBox}>
              <Text style={styles.approvalTitle}>
                {data.status === "APPROVED" ? "DIGITALLY APPROVED BY" : "DRAFT CREATED BY"}
              </Text>
              <Text style={styles.approvalName}>
                {data.status === "APPROVED"
                  ? data.approvedBy || "Authorized User"
                  : data.createdBy || "User"}
              </Text>
              <Text style={styles.approvalDate}>
                {data.status === "APPROVED" && data.approvedAt
                  ? `Approved on ${format(new Date(data.approvedAt), "dd/MM/yyyy HH:mm")}`
                  : `Created on ${format(new Date(data.createdAt), "dd/MM/yyyy HH:mm")}`}
              </Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}
