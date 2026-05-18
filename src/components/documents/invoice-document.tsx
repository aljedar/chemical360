/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
    borderBottomWidth: 2,
    borderBottomColor: "#17686F",
    paddingBottom: 15,
  },
  titleSection: {
    flexDirection: "column",
  },
  title: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 2,
    letterSpacing: -0.5,
  },
  subtitle: {
    color: "#17686F",
    textTransform: "uppercase",
    letterSpacing: 2,
    fontSize: 8,
    fontWeight: "bold",
  },
  metaTable: {
    width: "45%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  metaHeader: {
    backgroundColor: "#17686F",
    flexDirection: "row",
    padding: 6,
  },
  metaHeaderText: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    padding: 5,
  },
  metaLabel: {
    width: "40%",
    color: "#64748b",
    fontSize: 7,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  metaValue: {
    width: "60%",
    textAlign: "right",
    fontWeight: "bold",
    fontSize: 8,
  },
  addressSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 25,
  },
  addressBox: {
    width: "45%",
  },
  addressLabel: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    fontSize: 7,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginBottom: 6,
    alignSelf: "flex-start",
  },
  addressName: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#0f172a",
    marginBottom: 2,
  },
  addressText: {
    fontSize: 8,
    color: "#64748b",
    lineHeight: 1.4,
  },
  table: {
    marginTop: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    borderBottomWidth: 1,
    borderBottomColor: "#0f5156",
    paddingVertical: 8,
    paddingHorizontal: 5,
  },
  tableHeaderCol: {
    color: "#ffffff",
    fontSize: 7,
    fontWeight: "bold",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingVertical: 8,
    paddingHorizontal: 5,
    minHeight: 30,
    alignItems: "center",
  },
  tableRowEven: {
    backgroundColor: "#fafafa",
  },
  colNo: { width: "8%", textAlign: "center" },
  colDesc: { width: "47%" },
  colUnit: { width: "10%", textAlign: "center" },
  colPrice: { width: "12%", textAlign: "right" },
  colQty: { width: "10%", textAlign: "right" },
  colAmount: { width: "13%", textAlign: "right" },
  
  summarySection: {
    marginTop: 20,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  summaryBox: {
    width: "45%",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  totalRow: {
    backgroundColor: "#17686F",
    padding: 8,
    marginTop: 5,
    borderRadius: 4,
  },
  totalLabel: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 9,
  },
  totalValue: {
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 11,
  },
  wordsSection: {
    marginTop: 10,
    padding: 10,
    backgroundColor: "#f8fafc",
    borderLeftWidth: 3,
    borderLeftColor: "#17686F",
  },
  wordsLabel: {
    fontSize: 6,
    color: "#94a3b8",
    fontWeight: "bold",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  wordsText: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#334155",
    fontStyle: "italic",
  },
  footer: {
    marginTop: 40,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  bankBox: {
    width: "55%",
  },
  bankTitle: {
    fontSize: 7,
    fontWeight: "bold",
    color: "#17686F",
    textTransform: "uppercase",
    marginBottom: 6,
  },
  bankItem: {
    flexDirection: "row",
    marginBottom: 2,
  },
  bankLabel: {
    width: "25%",
    fontSize: 7,
    color: "#94a3b8",
  },
  bankValue: {
    width: "75%",
    fontSize: 7,
    color: "#475569",
    fontWeight: "bold",
  },
  signatureArea: {
    width: "40%",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signatureBox: {
    width: "48%",
    height: 80,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    borderRadius: 8,
    justifyContent: "flex-end",
    padding: 8,
    alignItems: "center",
  },
  signatureLine: {
    width: "100%",
    height: 1,
    backgroundColor: "#e2e8f0",
    marginBottom: 4,
  },
  signatureLabel: {
    fontSize: 6,
    color: "#cbd5e1",
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  bottomNote: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    color: "#cbd5e1",
    fontSize: 7,
    textTransform: "uppercase",
    letterSpacing: 1,
  }
})

interface InvoiceDocumentProps {
  invoice: any
  type: "TAX" | "PROFORMA"
}

export const InvoiceDocument = ({ invoice, type }: InvoiceDocumentProps) => {
  const client = invoice.jobOrder?.quotation?.enquiry?.client || invoice.quotation?.enquiry?.client
  const items = invoice.deliveryOrder 
    ? invoice.deliveryOrder.items.map((i: any) => ({
        description: i.jobOrderItem.itemMaster.description,
        unit: i.jobOrderItem.itemMaster.unit || "PCS",
        price: i.jobOrderItem.unitPrice,
        qty: i.qtyDelivered
      }))
    : invoice.jobOrder?.items?.map((i: any) => ({
        description: i.itemMaster.description,
        unit: i.itemMaster.unit || "PCS",
        price: i.unitPrice,
        qty: i.quantity
      })) || invoice.quotation?.quotationItems?.map((i: any) => ({
        description: i.name + (i.spec ? ` (${i.spec})` : ""),
        unit: "PCS",
        price: i.unitPrice,
        qty: i.qty
      })) || []

  const subtotal = items.reduce((sum: number, i: any) => sum + (i.price * i.qty), 0)
  const total = subtotal + invoice.vatAmount

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>{type === "TAX" ? "TAX INVOICE" : "PROFORMA INVOICE"}</Text>
            <Text style={styles.subtitle}>JEDAR STEEL FACTORY LLC</Text>
          </View>
          <View style={styles.metaTable}>
            <View style={styles.metaHeader}>
               <Text style={[styles.metaHeaderText, { width: "60%" }]}>Document Reference</Text>
               <Text style={[styles.metaHeaderText, { width: "40%", textAlign: "right" }]}>{invoice.invoiceNumber}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Date of Issue</Text>
              <Text style={styles.metaValue}>{new Date(invoice.issuedAt).toLocaleDateString()}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>LPO Reference</Text>
              <Text style={styles.metaValue}>{invoice.jobOrder?.clientPurchaseOrder || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Due Date</Text>
              <Text style={styles.metaValue}>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</Text>
            </View>
          </View>
        </View>

        {/* Addresses */}
        <View style={styles.addressSection}>
          <View style={styles.addressBox}>
            <Text style={styles.addressLabel}>Bill To</Text>
            <Text style={styles.addressName}>{client?.name}</Text>
            <Text style={[styles.addressText, { fontWeight: "bold", color: "#475569" }]}>TRN N°: {client?.trn || "N/A"}</Text>
            <Text style={styles.addressText}>{client?.address || "United Arab Emirates"}</Text>
            <Text style={styles.addressText}>{client?.email}</Text>
            <Text style={styles.addressText}>{client?.phone}</Text>
          </View>
          <View style={styles.addressBox}>
            <Text style={styles.addressLabel}>Supplier Node</Text>
            <Text style={styles.addressName}>JEDAR STEEL FACTORY LLC</Text>
            <Text style={[styles.addressText, { fontWeight: "bold", color: "#475569" }]}>TRN N°: 100344668300003</Text>
            <Text style={styles.addressText}>Umm Dera - Emirate of Umm Al Quwain</Text>
            <Text style={styles.addressText}>PO BOX: 4398</Text>
            <Text style={styles.addressText}>info@jedarsteel.com</Text>
          </View>
        </View>

        {/* Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCol, styles.colNo]}>#</Text>
            <Text style={[styles.tableHeaderCol, styles.colDesc]}>Description</Text>
            <Text style={[styles.tableHeaderCol, styles.colUnit]}>Unit</Text>
            <Text style={[styles.tableHeaderCol, styles.colPrice]}>Rate</Text>
            <Text style={[styles.tableHeaderCol, styles.colQty]}>Qty</Text>
            <Text style={[styles.tableHeaderCol, styles.colAmount]}>Amount</Text>
          </View>

          {items.map((item: any, idx: number) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 0 ? {} : styles.tableRowEven]}>
              <Text style={styles.colNo}>{idx + 1}</Text>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colUnit}>{item.unit}</Text>
              <Text style={styles.colPrice}>{item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              <Text style={styles.colQty}>{item.qty.toLocaleString()}</Text>
              <Text style={styles.colAmount}>{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>
          ))}
        </View>

        {/* Summary */}
        <View style={styles.summarySection}>
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.metaLabel}>Subtotal</Text>
              <Text style={styles.metaValue}>AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.metaLabel}>VAT (5%)</Text>
              <Text style={styles.metaValue}>AED {invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Grand Total</Text>
              <Text style={styles.totalValue}>AED {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>
          </View>
        </View>

        {/* Words Section */}
        <View style={styles.wordsSection}>
          <Text style={styles.wordsLabel}>Amount in Words</Text>
          <Text style={styles.wordsText}>{numberToWords(total).toUpperCase()}</Text>
        </View>

        {/* Bank & Signatures */}
        <View style={styles.footer}>
          <View style={styles.bankBox}>
            <Text style={styles.bankTitle}>Beneficiary Banking Credentials</Text>
            <View style={styles.bankItem}>
              <Text style={styles.bankLabel}>Beneficiary:</Text>
              <Text style={styles.bankValue}>JEDAR STEEL FACTORY LLC</Text>
            </View>
            <View style={styles.bankItem}>
              <Text style={styles.bankLabel}>Bank Name:</Text>
              <Text style={styles.bankValue}>National Bank of Umm Al Quwain</Text>
            </View>
            <View style={styles.bankItem}>
              <Text style={styles.bankLabel}>Account N°:</Text>
              <Text style={styles.bankValue}>0186463292</Text>
            </View>
            <View style={styles.bankItem}>
              <Text style={styles.bankLabel}>Swift Code:</Text>
              <Text style={styles.bankValue}>UMMQAEADXXX</Text>
            </View>
            <View style={styles.bankItem}>
              <Text style={styles.bankLabel}>IBAN:</Text>
              <Text style={styles.bankValue}>AE37042000000186463292</Text>
            </View>
          </View>

          <View style={styles.signatureArea}>
            <View style={styles.signatureBox}>
              <View style={styles.signatureLine} />
              <Text style={styles.signatureLabel}>Authorized Signature</Text>
            </View>
            <View style={styles.signatureBox}>
              <View style={styles.signatureLine} />
              <Text style={styles.signatureLabel}>Client Acknowledgement</Text>
            </View>
          </View>
        </View>

        <Text style={styles.bottomNote}>Electronic Document Generated via Jedar ARC ERP System</Text>
      </Page>
    </Document>
  )
}
