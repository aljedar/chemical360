/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },
  header: {
    marginBottom: 30,
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#17686F",
    letterSpacing: 8,
    textTransform: "uppercase",
    marginBottom: 20,
  },
  infoSection: {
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
  metaTable: {
    width: "45%",
    borderWidth: 1,
    borderColor: "#e2e8f0",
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
    backgroundColor: "#f8fafc",
    padding: 4,
  },
  metaValue: {
    width: "60%",
    textAlign: "right",
    fontWeight: "bold",
    fontSize: 8,
    padding: 4,
  },
  table: {
    marginTop: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    paddingVertical: 8,
    paddingHorizontal: 5,
  },
  tableHeaderCol: {
    color: "#ffffff",
    fontSize: 7,
    fontWeight: "bold",
    textTransform: "uppercase",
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
  colNo: { width: "8%", textAlign: "center" },
  colDesc: { width: "42%" },
  colUnit: { width: "10%", textAlign: "center" },
  colPurchased: { width: "13%", textAlign: "right" },
  colDelivered: { width: "13%", textAlign: "right", color: "#17686F", fontWeight: "bold" },
  colBalance: { width: "14%", textAlign: "right", fontWeight: "bold" },
  
  termsSection: {
    marginTop: 25,
    padding: 15,
    backgroundColor: "#f8fafc",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  termsTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#17686F",
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 10,
    letterSpacing: 2,
  },
  termItem: {
    flexDirection: "row",
    marginBottom: 4,
  },
  termBullet: {
    width: 10,
    fontSize: 8,
    color: "#17686F",
  },
  termText: {
    flex: 1,
    fontSize: 7,
    color: "#64748b",
    lineHeight: 1.4,
  },
  termBold: {
    fontWeight: "bold",
    color: "#334155",
  },
  remarksBox: {
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 6,
    marginTop: 4,
    minHeight: 45,
  },
  footer: {
    marginTop: 30,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  signatureBox: {
    width: "48%",
    height: 80,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    borderRadius: 20,
    justifyContent: "flex-end",
    padding: 10,
    alignItems: "center",
  },
  signatureLine: {
    width: "100%",
    height: 1,
    backgroundColor: "#e2e8f0",
    marginBottom: 4,
  },
  signatureLabel: {
    fontSize: 7,
    color: "#94a3b8",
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

export const DeliveryNoteDocument = ({ deliveryOrder }: { deliveryOrder: any }) => {
  const client = deliveryOrder.jobOrder?.quotation?.enquiry?.client
  
  const items = deliveryOrder.items.map((i: any) => {
    const totalDelivered = (i.jobOrderItem.deliveryItems || []).reduce((sum: number, di: any) => sum + di.qtyDelivered, 0)
    return {
        description: i.jobOrderItem.itemMaster.description,
        unit: i.jobOrderItem.itemMaster.unit || "PCS",
        purchasedQty: i.jobOrderItem.quantity,
        deliveredQty: i.qtyDelivered,
        balance: Math.max(0, i.jobOrderItem.quantity - totalDelivered)
    }
  })

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Delivery Note</Text>
        </View>

        <View style={styles.infoSection}>
          <View style={styles.addressBox}>
            <Text style={styles.addressLabel}>Delivered To</Text>
            <Text style={styles.addressName}>{client?.name}</Text>
            <Text style={[styles.addressText, { fontWeight: "bold" }]}>TRN N°: {client?.trn || "N/A"}</Text>
            <Text style={styles.addressText}>{client?.address || "United Arab Emirates"}</Text>
            <Text style={styles.addressText}>{client?.email}</Text>
            <Text style={styles.addressText}>{client?.phone}</Text>
          </View>
          <View style={styles.metaTable}>
            <View style={styles.metaRow}>
              <Text style={[styles.metaLabel, { backgroundColor: "#17686F", color: "#fff" }]}>Delivery Order N°</Text>
              <Text style={styles.metaValue}>{deliveryOrder.doNumber}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Date of Issue</Text>
              <Text style={styles.metaValue}>{new Date(deliveryOrder.date).toLocaleDateString()}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>LPO Reference</Text>
              <Text style={styles.metaValue}>{deliveryOrder.jobOrder?.clientPurchaseOrder || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Job Order N°</Text>
              <Text style={styles.metaValue}>JO-{deliveryOrder.jobOrderId.slice(0, 8).toUpperCase()}</Text>
            </View>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCol, styles.colNo]}>#</Text>
            <Text style={[styles.tableHeaderCol, styles.colDesc]}>Item Description</Text>
            <Text style={[styles.tableHeaderCol, styles.colUnit]}>Unit</Text>
            <Text style={[styles.tableHeaderCol, styles.colPurchased]}>Purchased</Text>
            <Text style={[styles.tableHeaderCol, styles.colDelivered]}>Delivered</Text>
            <Text style={[styles.tableHeaderCol, styles.colBalance]}>Balance</Text>
          </View>

          {items.map((item: any, idx: number) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={styles.colNo}>{idx + 1}</Text>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colUnit}>{item.unit}</Text>
              <Text style={styles.colPurchased}>{item.purchasedQty.toLocaleString()}</Text>
              <Text style={styles.colDelivered}>{item.deliveredQty.toLocaleString()}</Text>
              <Text style={styles.colBalance}>{item.balance.toLocaleString()}</Text>
            </View>
          ))}
        </View>

        <View style={styles.termsSection}>
          <Text style={styles.termsTitle}>Terms and Conditions</Text>
          <View style={styles.termItem}>
            <Text style={styles.termBullet}>o</Text>
            <Text style={styles.termText}><Text style={styles.termBold}>Inspection of Receipt:</Text> All goods must be inspected upon delivery. Any visible damage, missing items, or discrepancies must be reported to JSF in writing within 48 hours. Claims submitted beyond this period may not be accepted.</Text>
          </View>
          <View style={styles.termItem}>
            <Text style={styles.termBullet}>o</Text>
            <Text style={styles.termText}><Text style={styles.termBold}>Retention of Title:</Text> All goods remain the property of JSF until full payment is received, notwithstanding delivery and acceptance by the client.</Text>
          </View>
          <View style={styles.termItem}>
            <Text style={styles.termBullet}>o</Text>
            <Text style={styles.termText}><Text style={styles.termBold}>Packaging and Handling:</Text> Goods are packed with due care. JSF is not liable for damage occurring after handover to the transporter or during client unloading, unless otherwise agreed in writing.</Text>
          </View>
          <View style={styles.termItem}>
            <Text style={styles.termBullet}>o</Text>
            <Text style={styles.termText}><Text style={styles.termBold}>Acceptance of Delivery:</Text> The recipient's signature confirms receipt of goods in stated quantity and apparent good condition.</Text>
          </View>
          <View style={styles.termItem}>
            <Text style={styles.termBullet}>o</Text>
            <Text style={styles.termText}><Text style={styles.termBold}>Jurisdiction:</Text> All deliveries are subject to the governing law and jurisdiction stated in the commercial contract or quotation.</Text>
          </View>
          <View style={styles.termItem}>
            <Text style={styles.termBullet}>o</Text>
            <Text style={styles.termText}><Text style={styles.termBold}>Remarks:</Text></Text>
          </View>
          <View style={styles.remarksBox}>
            {(deliveryOrder.remarks || "").split('\n').map((line: string, i: number) => (
              <Text key={i} style={{ fontSize: 7, color: "#1e293b", marginBottom: 1 }}>{line}</Text>
            ))}
          </View>
        </View>

        <View style={styles.footer}>
          <View style={[styles.signatureBox, { backgroundColor: "#f8fafc" }]}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>Prepared By</Text>
          </View>
          <View style={styles.signatureBox}>
            <View style={styles.signatureLine} />
            <Text style={styles.signatureLabel}>Client Full Name & Signature</Text>
          </View>
        </View>

        <Text style={styles.bottomNote}>Electronic Delivery Record Generated via Jedar Steel Factory - ARC</Text>
      </Page>
    </Document>
  )
}
