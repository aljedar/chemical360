/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"

// Swiss Industrial Layout - Helvetica (Native PDF Support)
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 10,
    color: "#27272a",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 40,
    borderBottomWidth: 1,
    borderBottomColor: "#18181b",
    paddingBottom: 20,
  },
  logoSection: {
    flexDirection: "column",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#09090b",
    marginBottom: 4,
  },
  subtitle: {
    color: "#71717a",
    textTransform: "uppercase",
    letterSpacing: 2,
    fontSize: 8,
  },
  infoSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  infoColumn: {
    flexDirection: "column",
    gap: 4,
  },
  label: {
    fontSize: 7,
    textTransform: "uppercase",
    color: "#71717a",
    fontWeight: "bold",
  },
  table: {
    display: "flex",
    width: "auto",
    marginTop: 20,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomColor: "#f4f4f5",
    borderBottomWidth: 1,
    paddingVertical: 10,
    alignItems: "center",
  },
  tableHead: {
    backgroundColor: "#fafafa",
    borderTopColor: "#18181b",
    borderTopWidth: 2,
    borderBottomColor: "#18181b",
    borderBottomWidth: 1,
  },
  col1: { width: "15%" },
  col2: { width: "45%" },
  col3: { width: "10%", textAlign: "right" },
  col4: { width: "15%", textAlign: "right" },
  col5: { width: "15%", textAlign: "right" },
  summarySection: {
    marginTop: 40,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  summaryBox: {
    width: "40%",
    paddingTop: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomColor: "#f4f4f5",
    borderBottomWidth: 1,
  },
  totalRow: {
    borderTopWidth: 2,
    borderTopColor: "#09090b",
    marginTop: 10,
    paddingTop: 12,
    fontSize: 14,
    fontWeight: "bold",
    borderBottomWidth: 0,
  },
  footer: {
    position: "absolute",
    bottom: 40,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    color: "#a1a1aa",
    fontSize: 7,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  signatureSection: {
    marginTop: 60,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 40,
  },
  signatureBox: {
    width: "45%",
    borderTopWidth: 1,
    borderTopColor: "#e4e4e7",
    paddingTop: 10,
    alignItems: "center",
  },
  signatureImage: {
    height: 40,
    marginBottom: 8,
  },
})

interface QuotationPDFProps {
  quotation: any
  client: any
  items: any[]
}

export const QuotationDocument = ({ quotation, client, items }: QuotationPDFProps) => {
  const subtotal = items.reduce((acc, item) => acc + (item.qty * item.unitPrice), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoSection}>
            <Text style={styles.title}>QUOTATION</Text>
            <Text style={styles.subtitle}>JAF ARC MANUFACTURING</Text>
          </View>
          <View style={{ textAlign: "right", marginTop: 4 }}>
            <Text style={{ fontWeight: "bold", fontSize: 12 }}>#{quotation.enquiry.enquiryNumber}</Text>
            <Text style={{ color: "#71717a", fontSize: 9 }}>VERSION {quotation.version}</Text>
            <Text style={{ color: "#71717a", fontSize: 9 }}>DATE {quotation.sentAt ? new Date(quotation.sentAt).toLocaleDateString() : "DRAFT"}</Text>
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <Text style={styles.label}>CLIENT INFORMATION</Text>
            <Text style={{ fontWeight: "bold", fontSize: 11, marginBottom: 2 }}>{client.name}</Text>
            <Text>{client.company || ""}</Text>
            <Text>{client.email || ""}</Text>
          </View>
        </View>

        {/* Table */}
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]}>
            <Text style={[styles.label, styles.col1]}>ITEM CODE</Text>
            <Text style={[styles.label, styles.col2]}>DESCRIPTION</Text>
            <Text style={[styles.label, styles.col3]}>QTY</Text>
            <Text style={[styles.label, styles.col4]}>UNIT PRICE</Text>
            <Text style={[styles.label, styles.col5]}>AMOUNT</Text>
          </View>

          {items.map((item, idx) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={styles.col1}>{item.itemCode}</Text>
              <View style={styles.col2}>
                <Text style={{ fontWeight: "bold" }}>{item.name}</Text>
                <Text style={{ fontSize: 7, color: "#71717a", marginTop: 4 }}>{item.spec}</Text>
              </View>
              <Text style={styles.col3}>{item.qty}</Text>
              <Text style={styles.col4}>AED {item.unitPrice.toFixed(2)}</Text>
              <Text style={styles.col5}>AED {(item.qty * item.unitPrice).toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Summary */}
        <View style={styles.summarySection}>
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.label}>SUBTOTAL</Text>
              <Text style={{ fontWeight: "bold" }}>AED {subtotal.toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.label}>VAT (5%)</Text>
              <Text style={{ fontWeight: "bold" }}>AED {vat.toFixed(2)}</Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={{ color: "#000", fontWeight: "bold" }}>GRAND TOTAL</Text>
              <Text style={{ color: "#000", fontWeight: "bold" }}>AED {total.toFixed(2)}</Text>
            </View>
          </View>
        </View>

        {/* Signatures */}
        <View style={styles.signatureSection}>
          <View style={styles.signatureBox}>
            {quotation.preparedBySignature && (
              /* eslint-disable-next-line jsx-a11y/alt-text */
              <Image src={quotation.preparedBySignature} style={styles.signatureImage} />
            )}
            <Text style={styles.label}>PREPARED BY: {quotation.preparedBy || "—"}</Text>
          </View>
          <View style={styles.signatureBox}>
            {quotation.approvedBySignature && (
              /* eslint-disable-next-line jsx-a11y/alt-text */
              <Image src={quotation.approvedBySignature} style={styles.signatureImage} />
            )}
            <Text style={styles.label}>AUTHORIZED SIGNATORY: {quotation.approvedBy || "—"}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>GENERATED VIA JSF CRM SYSTEM</Text>
          <Text>PAGE 1 OF 1</Text>
        </View>
      </Page>
    </Document>
  )
}
