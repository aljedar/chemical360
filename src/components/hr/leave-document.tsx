/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { format } from "date-fns"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    paddingTop: 85,
    paddingBottom: 85,
    paddingHorizontal: 35,
    fontFamily: "Helvetica",
    fontSize: 9.5,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },
  // Full-width corporate dark teal banner matching Goods Receipt Notice header
  headerBanner: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 72,
    backgroundColor: "#17686F",
    paddingHorizontal: 35,
    paddingTop: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  headerMetaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 6,
  },
  headerMetaLeft: {
    flexDirection: "column",
    gap: 2,
  },
  headerMetaRight: {
    flexDirection: "column",
    alignItems: "flex-end",
    gap: 2,
  },
  headerMetaText: {
    fontSize: 8.5,
    fontFamily: "Helvetica",
    color: "#e2e8f0",
  },
  headerMetaTextBold: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#ffffff",
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#17686F",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 8,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: "#17686F",
  },
  grid: {
    marginBottom: 8,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 5,
    alignItems: "center",
  },
  labelCol: {
    width: "28%",
    fontFamily: "Helvetica-Bold",
    color: "#475569",
    fontSize: 8.5,
    textTransform: "uppercase",
  },
  valueCol: {
    width: "72%",
    fontFamily: "Helvetica",
    color: "#0f172a",
    fontSize: 9,
  },
  valueColBold: {
    width: "72%",
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
    fontSize: 9,
  },
  warningCard: {
    marginTop: 10,
    marginBottom: 10,
    padding: 10,
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 4,
  },
  warningTitle: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#92400e",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  warningBody: {
    fontSize: 8.5,
    fontFamily: "Helvetica",
    color: "#78350f",
    lineHeight: 1.35,
  },
  signatureContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 30,
  },
  signatureWrapper: {
    width: 220,
  },
  signatureBox: {
    marginTop: 5,
    borderTopWidth: 1,
    borderTopColor: "#0f172a",
    textAlign: "center",
    paddingTop: 5,
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
  },
})

export const LeaveDocument = ({ 
  leaveRequest, 
  employee,
  footerUrl,
}: { 
  leaveRequest: any
  employee: any
  headerUrl?: string
  footerUrl?: string
  logoUrl?: string
}) => {
  const isDisciplinary = Boolean(
    leaveRequest.isMandatory || 
    leaveRequest.origin === "HR_MANDATORY" || 
    leaveRequest.warningNotice
  )
  const empCode = employee.internalId || employee.employeeCode || "N/A"
  const appliedDate = leaveRequest.appliedAt || leaveRequest.createdAt
  const formattedAppliedDate = appliedDate ? format(new Date(appliedDate), "dd/MM/yyyy HH:mm") : "N/A"
  const formattedStartDate = leaveRequest.startDate ? format(new Date(leaveRequest.startDate), "dd/MM/yyyy") : "—"
  const formattedEndDate = leaveRequest.endDate ? format(new Date(leaveRequest.endDate), "dd/MM/yyyy") : "—"

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Full-width dark teal banner header */}
        <View style={styles.headerBanner} fixed>
          <Text style={styles.headerTitle}>
            {isDisciplinary ? "FORMAL WARNING LETTER" : "LEAVE APPLICATION FORM"}
          </Text>
          <View style={styles.headerMetaRow}>
            <View style={styles.headerMetaLeft}>
              <Text style={styles.headerMetaText}>
                {isDisciplinary ? "Warning Ref N°:" : "Leave Ref N°:"} <Text style={styles.headerMetaTextBold}>{leaveRequest.referenceNumber || "PENDING"}</Text>
              </Text>
              <Text style={styles.headerMetaText}>
                Employee: <Text style={styles.headerMetaTextBold}>{employee.name} {employee.lastName || ""}</Text> ({empCode})
              </Text>
            </View>
            <View style={styles.headerMetaRight}>
              <Text style={styles.headerMetaText}>
                {isDisciplinary ? "Date Issued:" : "Date Registered:"} <Text style={styles.headerMetaTextBold}>{formattedAppliedDate}</Text>
              </Text>
              <Text style={styles.headerMetaText}>
                Status: <Text style={styles.headerMetaTextBold}>{leaveRequest.status || "APPROVED"}</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Section 1: Employee Particulars */}
        <Text style={styles.sectionTitle}>EMPLOYEE PARTICULARS</Text>
        <View style={styles.grid}>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Full Name:</Text>
            <Text style={styles.valueColBold}>{employee.name} {employee.lastName || ""}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Employee ID:</Text>
            <Text style={styles.valueCol}>{empCode}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Designation / Role:</Text>
            <Text style={styles.valueCol}>{employee.designation || "N/A"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Department:</Text>
            <Text style={styles.valueCol}>{employee.department || "N/A"}</Text>
          </View>
        </View>

        {/* Section 2: Leave / Sanction Particulars */}
        <Text style={styles.sectionTitle}>
          {isDisciplinary ? "DISCIPLINARY SANCTION & MANDATORY LEAVE" : "LEAVE PARTICULARS & SCHEDULE"}
        </Text>
        <View style={styles.grid}>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Leave Category:</Text>
            <Text style={styles.valueColBold}>{leaveRequest.type || "Annual Leave"}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Classification:</Text>
            <Text style={styles.valueCol}>
              {leaveRequest.isUnpaid ? "Unpaid Leave (Deductible)" : "Paid Leave"} 
              {leaveRequest.isMandatory ? " • HR Initiated Mandatory Action" : " • Voluntary Employee Request"}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Duration (Period):</Text>
            <Text style={styles.valueCol}>{formattedStartDate} to {formattedEndDate}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Total Days:</Text>
            <Text style={styles.valueColBold}>{leaveRequest.days} Working Day(s)</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>{isDisciplinary ? "Stated Infraction:" : "Stated Reason:"}</Text>
            <Text style={styles.valueCol}>{leaveRequest.reason || "N/A"}</Text>
          </View>
        </View>

        {/* Disciplinary Warning Notice Card (if applicable) */}
        {leaveRequest.warningNotice && (
          <View style={styles.warningCard}>
            <Text style={styles.warningTitle}>⚠️ Official Disciplinary Notice & Management Directive</Text>
            <Text style={styles.warningBody}>{leaveRequest.warningNotice}</Text>
          </View>
        )}

        {/* Section 3: Authorization & Signatures */}
        <View style={styles.signatureContainer}>
          <View style={styles.signatureWrapper}>
            {leaveRequest.signature ? (
              <View style={{ flexDirection: "row", alignItems: "center", height: 45, paddingHorizontal: 4 }}>
                <Image src={leaveRequest.signature} style={{ width: 60, height: 35, objectFit: "contain" }} />
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold" }}>
                    Digitally signed by {employee.name} {employee.lastName || ""}
                  </Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>
                    Date: {formatSignatureDate(leaveRequest.createdAt)}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={{ height: 45, justifyContent: "center", alignItems: "center" }}>
                <Text style={{ fontSize: 7, color: "#94a3b8", fontStyle: "italic" }}>
                  {leaveRequest.isMandatory ? "HR Enforced Disciplinary Sanction" : "Employee Signature on File"}
                </Text>
              </View>
            )}
            <View style={styles.signatureBox}>
              <Text>Employee Signature</Text>
            </View>
          </View>

          <View style={styles.signatureWrapper}>
            {leaveRequest.managerSignature ? (
              <View style={{ flexDirection: "row", alignItems: "center", height: 45, paddingHorizontal: 4 }}>
                <Image src={leaveRequest.managerSignature} style={{ width: 60, height: 35, objectFit: "contain" }} />
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: leaveRequest.status === "REJECTED" ? "#dc2626" : "#0f172a" }}>
                    {leaveRequest.status === "REJECTED" ? "Digitally Reviewed / Rejected by " : "Digitally Approved by "}
                    {leaveRequest.managerName || "Raphael Constantine"}
                  </Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>
                    Date: {formatSignatureDate(new Date(leaveRequest.updatedAt || leaveRequest.createdAt))}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={{ height: 45, justifyContent: "center", alignItems: "center" }}>
                <Text style={{ fontSize: 7, color: "#94a3b8", fontStyle: "italic" }}>Pending Management Authorization</Text>
              </View>
            )}
            <View style={styles.signatureBox}>
              <Text>Manager Approval</Text>
            </View>
          </View>
        </View>

        {/* Corporate Footer (omitted on disciplinary/warning letters) */}
        {footerUrl && !isDisciplinary && (
          <Image 
            src={footerUrl} 
            style={{ position: "absolute", bottom: 0, left: 0, width: 595, height: 82 }} 
            fixed 
          />
        )}
      </Page>
    </Document>
  )
}
