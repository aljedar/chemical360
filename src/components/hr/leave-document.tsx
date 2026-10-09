/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { format } from "date-fns"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    paddingTop: 125,
    paddingBottom: 95,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#000000",
    backgroundColor: "#ffffff",
  },
  headerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 107,
    objectFit: "contain",
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 595,
    height: 82,
  },
  watermark: {
    position: "absolute",
    top: "30%",
    left: "25%",
    width: "50%",
    opacity: 0.07,
  },
  title: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    marginBottom: 20,
    textDecoration: "underline",
    color: "#17686F",
  },
  section: {
    marginBottom: 20,
  },
  row: {
    flexDirection: "row",
    marginBottom: 10,
    // FIX: was borderBottomColor:"#eeeeee" (near-white) — invisible in PDF
    borderBottomWidth: 1,
    borderBottomColor: "#cccccc",
    paddingBottom: 5,
  },
  label: {
    width: "30%",
    fontFamily: "Helvetica-Bold",
    color: "#555555",
  },
  value: {
    width: "70%",
    fontFamily: "Helvetica",
  },
  signatureBox: {
    marginTop: 40,
    borderTopWidth: 1,
    borderTopColor: "#000000",
    width: 200,
    textAlign: "center",
    paddingTop: 5,
  },
  signatureContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 50,
  },
  signatureImage: {
    width: 150,
    height: 50,
    marginBottom: 5,
  }
})

export const LeaveDocument = ({ 
  leaveRequest, 
  employee,
  headerUrl,
  footerUrl,
  logoUrl
}: { 
  leaveRequest: any
  employee: any
  headerUrl: string
  footerUrl: string
  logoUrl: string
}) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Use the new leave header image without cropping */}
        {headerUrl && <Image src={headerUrl} style={styles.headerImage} fixed />}
        
        <Text style={{ ...styles.title, marginTop: -20 }}>LEAVE APPLICATION FORM</Text>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={styles.label}>Reference Number:</Text>
            <Text style={styles.value}>{leaveRequest.referenceNumber || "PENDING"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Employee Name:</Text>
            <Text style={styles.value}>{employee.name} {employee.lastName || ""}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Designation:</Text>
            <Text style={styles.value}>{employee.designation || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Department:</Text>
            <Text style={styles.value}>{employee.department || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Leave Type:</Text>
            <Text style={styles.value}>{leaveRequest.type}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Reason:</Text>
            <Text style={styles.value}>{leaveRequest.reason}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Start Date:</Text>
            <Text style={styles.value}>{leaveRequest.startDate ? format(new Date(leaveRequest.startDate), "dd/MM/yyyy") : ""}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>End Date:</Text>
            <Text style={styles.value}>{leaveRequest.endDate ? format(new Date(leaveRequest.endDate), "dd/MM/yyyy") : ""}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total Days:</Text>
            <Text style={styles.value}>{leaveRequest.days}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Status:</Text>
            <Text style={styles.value}>{leaveRequest.status}</Text>
          </View>
        </View>

        <View style={styles.signatureContainer}>
          <View>
            {leaveRequest.signature ? (
              <View style={{ flexDirection: "row", alignItems: "center", height: 50, paddingHorizontal: 6, paddingTop: 5 }}>
                <Image src={leaveRequest.signature} style={{ width: 60, height: 40, objectFit: "contain" }} />
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {employee.name} {employee.lastName || ""}</Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(leaveRequest.createdAt)}</Text>
                </View>
              </View>
            ) : (
              <View style={{ height: 50 }} />
            )}
            <View style={styles.signatureBox}>
              <Text>Employee Signature</Text>
            </View>
          </View>
          <View>
            {leaveRequest.managerSignature ? (
              <View style={{ flexDirection: "row", alignItems: "center", height: 50, paddingHorizontal: 6, paddingTop: 5 }}>
                <Image src={leaveRequest.managerSignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontWeight: "bold", color: leaveRequest.status === "REJECTED" ? "#dc2626" : "#0f172a" }}>
                    {leaveRequest.status === "REJECTED" ? "Digitally Reviewed / Rejected by " : "Digitally Approved by "}
                    {leaveRequest.managerName || "Manager"}
                  </Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>
                    Date: {formatSignatureDate(new Date(leaveRequest.updatedAt || leaveRequest.createdAt))}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={{ height: 50, justifyContent: "center", alignItems: "center" }}>
                {leaveRequest.status === "PENDING" && (
                  <Text style={{ fontSize: 7, color: "#94a3b8", fontStyle: "italic" }}>Pending Management Authorization</Text>
                )}
                {leaveRequest.status === "REJECTED" && (
                  <Text style={{ fontSize: 7, color: "#ef4444", fontStyle: "italic" }}>Application Rejected</Text>
                )}
              </View>
            )}
            <View style={styles.signatureBox}>
              <Text>{leaveRequest.status === "REJECTED" ? "Management Review" : "Manager Approval"}</Text>
            </View>
          </View>
        </View>

        {/* Use the new leave footer image without cropping */}
        {footerUrl && <Image src={footerUrl} style={{ position: "absolute", bottom: 0, left: 0, width: 595, height: 82 }} fixed />}
      </Page>
    </Document>
  )
}
