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
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#17686F",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 14,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: "#17686F",
  },
  grid: {
    marginBottom: 6,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#e2e8f0",
    paddingVertical: 4.5,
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
  directiveCard: {
    marginTop: 8,
    marginBottom: 8,
    padding: 10,
    backgroundColor: "#fffbeb",
    borderWidth: 1,
    borderColor: "#fde68a",
    borderRadius: 4,
  },
  directiveText: {
    fontSize: 8.5,
    fontFamily: "Helvetica",
    color: "#78350f",
    lineHeight: 1.4,
  },
  legalNoticeBox: {
    marginTop: 8,
    marginBottom: 12,
    padding: 8,
    backgroundColor: "#f8fafc",
    borderWidth: 0.5,
    borderColor: "#cbd5e1",
    borderRadius: 4,
  },
  legalNoticeTitle: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
    textTransform: "uppercase",
    marginBottom: 3,
  },
  legalNoticeText: {
    fontSize: 7.5,
    fontFamily: "Helvetica",
    color: "#64748b",
    lineHeight: 1.35,
  },
  signatureContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 20,
  },
  signatureWrapper: {
    width: 230,
  },
  signatureBox: {
    marginTop: 5,
    borderTopWidth: 1,
    borderTopColor: "#0f172a",
    textAlign: "center",
    paddingTop: 5,
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#334155",
  },
  signatureNote: {
    fontSize: 6.5,
    color: "#64748b",
    marginTop: 2,
    textAlign: "center",
  },
})

interface WarningLetterDocumentProps {
  leaveRequest: any
  employee: any
  footerUrl?: string
}

export const WarningLetterDocument = ({
  leaveRequest,
  employee,
  footerUrl,
}: WarningLetterDocumentProps) => {
  const empCode = employee.employeeCode || employee.internalId || "N/A"
  const issueDate = leaveRequest.appliedAt || leaveRequest.createdAt
  const formattedIssueDate = issueDate ? format(new Date(issueDate), "dd/MM/yyyy HH:mm") : "N/A"
  const formattedStartDate = leaveRequest.startDate ? format(new Date(leaveRequest.startDate), "dd/MM/yyyy") : "—"
  const formattedEndDate = leaveRequest.endDate ? format(new Date(leaveRequest.endDate), "dd/MM/yyyy") : "—"

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Full-width corporate dark teal banner header */}
        <View style={styles.headerBanner} fixed>
          <Text style={styles.headerTitle}>FORMAL WARNING LETTER</Text>
          <View style={styles.headerMetaRow}>
            <View style={styles.headerMetaLeft}>
              <Text style={styles.headerMetaText}>
                Warning Ref N°: <Text style={styles.headerMetaTextBold}>{leaveRequest.referenceNumber || "HR-DISC"}</Text>
              </Text>
              <Text style={styles.headerMetaText}>
                Employee: <Text style={styles.headerMetaTextBold}>{employee.name} {employee.lastName || ""}</Text> ({empCode})
              </Text>
            </View>
            <View style={styles.headerMetaRight}>
              <Text style={styles.headerMetaText}>
                Date Issued: <Text style={styles.headerMetaTextBold}>{formattedIssueDate}</Text>
              </Text>
              <Text style={styles.headerMetaText}>
                Classification: <Text style={styles.headerMetaTextBold}>Disciplinary Action & Sanction</Text>
              </Text>
            </View>
          </View>
        </View>

        {/* Section 1: Employee Particulars */}
        <Text style={styles.sectionTitle}>1. EMPLOYEE & INCIDENT PARTICULARS</Text>
        <View style={styles.grid}>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Employee Name:</Text>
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
          <View style={styles.row}>
            <Text style={styles.labelCol}>Sanction Period:</Text>
            <Text style={styles.valueColBold}>
              {formattedStartDate} to {formattedEndDate} ({leaveRequest.days} Day(s) Mandatory Unpaid Leave)
            </Text>
          </View>
        </View>

        {/* Section 2: Nature of Infraction */}
        <Text style={styles.sectionTitle}>2. NATURE OF INFRACTION / OFFENSE</Text>
        <View style={styles.grid}>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Violation Type:</Text>
            <Text style={styles.valueColBold}>Occupational Safety & Health Breach / Insubordination</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.labelCol}>Incident Summary:</Text>
            <Text style={styles.valueCol}>{leaveRequest.reason || "Non-compliance with company safety policies and direct supervisory instructions."}</Text>
          </View>
        </View>

        {/* Section 3: Official Management Directive */}
        <Text style={styles.sectionTitle}>3. OFFICIAL MANAGEMENT DIRECTIVES & SANCTIONS</Text>
        <View style={styles.directiveCard}>
          <Text style={styles.directiveText}>
            {leaveRequest.warningNotice || leaveRequest.reason || "You are hereby served with this official disciplinary notice for serious breach of company safety regulations and insubordination."}
          </Text>
        </View>

        {/* Section 4: Statutory Legal Warning */}
        <View style={styles.legalNoticeBox}>
          <Text style={styles.legalNoticeTitle}>Notice Under Applicable UAE Labour Law (Federal Decree-Law No. 33 of 2021):</Text>
          <Text style={styles.legalNoticeText}>
            This formal document constitutes an official disciplinary warning recorded in your employment file pursuant to Article 39 of UAE Labour Law. Compliance with JSF Occupational Health and Safety rules is mandatory. Continued failure to follow safety guidelines or lawful management directives will result in formal disciplinary escalation, up to and including termination of employment under Article 44.
          </Text>
        </View>

        {/* Section 5: Authorization & Acknowledgement Signatures */}
        <View style={styles.signatureContainer}>
          {/* Employee Acknowledgement */}
          <View style={styles.signatureWrapper}>
            <View style={{ height: 45, justifyContent: "center", alignItems: "center" }}>
              <Text style={{ fontSize: 7, color: "#64748b", fontStyle: "italic", textAlign: "center" }}>
                I acknowledge receipt of this disciplinary warning notice and understand the required corrective actions.
              </Text>
            </View>
            <View style={styles.signatureBox}>
              <Text>Employee Acknowledgement</Text>
            </View>
            <Text style={styles.signatureNote}>Signature & Date of Receipt</Text>
          </View>

          {/* Authorizing Manager Endorsement */}
          <View style={styles.signatureWrapper}>
            {leaveRequest.managerSignature ? (
              <View style={{ flexDirection: "row", alignItems: "center", height: 45, paddingHorizontal: 4 }}>
                <Image src={leaveRequest.managerSignature} style={{ width: 60, height: 35, objectFit: "contain" }} />
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontFamily: "Helvetica-Bold", color: "#0f172a" }}>
                    Digitally Authorized by {leaveRequest.managerName || "Raphael Constantine"}
                  </Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>
                    Date: {formatSignatureDate(new Date(leaveRequest.updatedAt || leaveRequest.createdAt))}
                  </Text>
                </View>
              </View>
            ) : (
              <View style={{ height: 45, justifyContent: "center", alignItems: "center" }}>
                <Text style={{ fontSize: 7, color: "#94a3b8", fontStyle: "italic" }}>Authorized Signatory Endorsement</Text>
              </View>
            )}
            <View style={styles.signatureBox}>
              <Text>Authorized Management Signatory</Text>
            </View>
            <Text style={styles.signatureNote}>Jedar Steel Factory Management / HR</Text>
          </View>
        </View>

        {/* Corporate Footer */}
        {footerUrl && (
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
