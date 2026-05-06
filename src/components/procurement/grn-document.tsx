/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    paddingTop: 120,
    paddingBottom: 100,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#27272a",
    backgroundColor: "#ffffff",
  },
  headerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
  },
  titleSection: {
    marginBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e4e4e7",
    paddingBottom: 10,
  },
  mainTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0a4347",
    textTransform: "uppercase",
  },
  infoSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
  },
  infoColumn: {
    width: "48%",
  },
  label: {
    fontSize: 7,
    textTransform: "uppercase",
    color: "#71717a",
    fontWeight: "bold",
    marginBottom: 4,
  },
  value: {
    fontSize: 10,
    fontWeight: "bold",
    color: "#09090b",
  },
  table: {
    marginTop: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f8fafc",
    borderBottomWidth: 2,
    borderBottomColor: "#0a4347",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingVertical: 10,
    paddingHorizontal: 4,
  },
  colNo: { width: "8%" },
  colDesc: { width: "62%" },
  colUnit: { width: "15%", textAlign: "center" },
  colQty: { width: "15%", textAlign: "right" },
  pageNumber: {
    position: "absolute",
    bottom: 20,
    right: 40,
    fontSize: 7,
    color: "#ffffff", // White to show over the teal footer if needed, or adjust position
  }
})

interface GRNPDFProps {
  grn: any
  supplier: any
  po: any
  items: any[]
  headerUrl: string
  footerUrl: string
}

export const GRNDocument = ({ grn, supplier, po, items, headerUrl, footerUrl }: GRNPDFProps) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* BRANDED HEADER IMAGE */}
        <Image src={headerUrl} style={styles.headerImage} fixed />

        {/* DOCUMENT TITLE */}
        <View style={styles.titleSection}>
          <Text style={styles.mainTitle}>Goods Receipt Notice</Text>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 5 }}>
            <Text style={{ fontWeight: "bold" }}>GRN Reference: {grn.grnNumber}</Text>
            <Text>Date: {new Date(grn.receivedAt).toLocaleDateString()}</Text>
          </View>
        </View>

        {/* INFO SECTION */}
        <View style={styles.infoSection}>
          <View style={styles.infoColumn}>
            <Text style={styles.label}>Supplier Source</Text>
            <Text style={styles.value}>{supplier.name}</Text>
            <Text style={{ color: "#64748b", marginTop: 2 }}>{supplier.email || "No email"}</Text>
            <Text style={{ color: "#64748b" }}>{supplier.country || "N/A"}</Text>
          </View>
          <View style={[styles.infoColumn, { textAlign: "right" }]}>
            <Text style={styles.label}>Acquisition Reference</Text>
            <Text style={styles.value}>{po.poNumber}</Text>
            <Text style={{ color: "#64748b", marginTop: 2 }}>Invoice: {grn.invoiceNumber}</Text>
            <Text style={{ color: "#64748b" }}>Receiver: {grn.receivedBy || "Admin"}</Text>
          </View>
        </View>

        {/* ITEMS TABLE */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.label, styles.colNo, { color: "#0a4347" }]}>#</Text>
            <Text style={[styles.label, styles.colDesc, { color: "#0a4347" }]}>Material Specification</Text>
            <Text style={[styles.label, styles.colUnit, { color: "#0a4347" }]}>Unit</Text>
            <Text style={[styles.label, styles.colQty, { color: "#0a4347" }]}>Qty Received</Text>
          </View>

          {items.map((item, idx) => (
            <View key={idx} style={styles.tableRow} wrap={false}>
              <Text style={styles.colNo}>{idx + 1}</Text>
              <View style={styles.colDesc}>
                <Text style={{ fontWeight: "bold" }}>{item.poItem?.description || "N/A"}</Text>
                {item.batchId && <Text style={{ fontSize: 7, color: "#64748b", marginTop: 2 }}>Batch: {item.batchId}</Text>}
              </View>
              <Text style={styles.colUnit}>{item.poItem?.unit || "—"}</Text>
              <Text style={styles.colQty}>{item.qtyReceived}</Text>
            </View>
          ))}
        </View>

        {/* REMARKS */}
        {grn.notes && (
          <View style={{ marginTop: 20 }} wrap={false}>
            <Text style={styles.label}>Execution Remarks</Text>
            <Text style={{ fontSize: 8, color: "#475569", fontStyle: "italic" }}>{grn.notes}</Text>
          </View>
        )}

        {/* BRANDED FOOTER IMAGE */}
        <Image src={footerUrl} style={styles.footerImage} fixed />
        
        <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => (
          `Page ${pageNumber} of ${totalPages}`
        )} />
      </Page>
    </Document>
  )
}
