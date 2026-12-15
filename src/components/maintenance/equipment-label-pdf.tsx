import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"
import { format } from "date-fns"

const styles = StyleSheet.create({
  page: {
    width: 283,
    height: 142,
    padding: 10,
    fontFamily: "Helvetica",
    backgroundColor: "#FFFFFF",
    justifyContent: "space-between",
  },
  header: {
    backgroundColor: "#2C585F",
    color: "#FFFFFF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 3,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.4,
  },
  headerRight: {
    fontSize: 7,
  },
  idBox: {
    borderWidth: 1.2,
    borderColor: "#2C585F",
    borderRadius: 3,
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: "center",
    marginVertical: 4,
    backgroundColor: "#F8FAFC",
  },
  eqId: {
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#0F172A",
  },
  desc: {
    fontSize: 7.5,
    color: "#334155",
    marginBottom: 4,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.6,
    borderTopColor: "#CBD5E1",
    paddingTop: 4,
    fontSize: 7,
    color: "#475569",
  },
})

export function EquipmentLabelPdf({
  equipmentId,
  brand,
  modelName,
  location,
  registrationDate,
  nextInspectionDate,
  nextCalibrationDate,
}: {
  equipmentId: string
  brand: string
  modelName: string
  location: string
  registrationDate: Date
  nextInspectionDate: Date | null
  nextCalibrationDate: Date | null
}) {
  return (
    <Document>
      <Page size={{ width: 283, height: 142 }} style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>JSF • ISO 9001 ASSET TAG</Text>
          <Text style={styles.headerRight}>{location}</Text>
        </View>

        <View style={styles.idBox}>
          <Text style={styles.eqId}>{equipmentId}</Text>
        </View>

        <Text style={styles.desc}>
          {`${brand} — ${modelName}`.slice(0, 80)}
        </Text>

        <View style={styles.footer}>
          <Text>Reg: {format(new Date(registrationDate), "dd/MM/yyyy")}</Text>
          <Text>
            Insp: {nextInspectionDate ? format(new Date(nextInspectionDate), "dd/MM/yy") : "N/A"}
          </Text>
          <Text>
            Cal: {nextCalibrationDate ? format(new Date(nextCalibrationDate), "dd/MM/yy") : "N/A"}
          </Text>
        </View>
      </Page>
    </Document>
  )
}
