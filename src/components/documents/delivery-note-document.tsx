/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import { format } from "date-fns"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"

const THEME = {
  primary: "#17686F", // Dark teal
  border: "#000000",
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 125,
    paddingBottom: 95,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#000000",
    backgroundColor: "#ffffff",
  },
  headerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 595,
    height: 131,
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 595,
    height: 112,
  },
  titleSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    marginTop: 5,
  },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: THEME.primary,
    letterSpacing: 0.5,
  },
  metaContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  infoSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  metaTableLeft: {
    width: "48%",
    borderWidth: 1,
    borderColor: THEME.border,
  },
  metaTableRight: {
    width: "48%",
    borderWidth: 1,
    borderColor: THEME.border,
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    alignItems: "stretch",
  },
  metaRowLast: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  metaLabel: {
    width: "35%",
    fontSize: 8,
    fontWeight: 600,
    paddingHorizontal: 6,
    paddingVertical: 5,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  metaValue: {
    width: "65%",
    fontSize: 8,
    paddingHorizontal: 6,
    paddingVertical: 5,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: THEME.border,
  },
  metaLabelDark: {
    backgroundColor: THEME.primary,
    color: "#ffffff",
    fontWeight: 600,
  },
  metaValueDark: {
    backgroundColor: THEME.primary,
    color: "#ffffff",
    fontWeight: 700,
  borderRightWidth: 1, borderRightColor: "#000000"},
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 15,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: THEME.primary,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    alignItems: "stretch",
  },
  tableHeaderCol: { color: "#ffffff", fontSize: 7.5, fontWeight: 600, textAlign: "center" },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
    alignItems: "stretch",
  },
  tableRowLast: {
    borderBottomWidth: 0,
  },
  tableCol: {
    fontSize: 7.5,
    paddingHorizontal: 6,
    paddingVertical: 5,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: THEME.border,
    fontWeight: 400,
  },
  colNo: { width: "8%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colDesc: { width: "40%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colUnit: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colPurchased: { width: "14%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colDelivered: { width: "14%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colBalance: { width: "14%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  termsSection: {
    marginBottom: 10,
  },
  termsTitle: {
    fontSize: 10,
    fontWeight: 700,
    textAlign: "center",
    textTransform: "uppercase",
    marginBottom: 8,
    letterSpacing: 1,
  },
  termItem: {
    flexDirection: "row",
    marginBottom: 4,
    paddingRight: 10,
  },
  termBullet: {
    width: 12,
    fontSize: 8,
    textAlign: "center",
  },
  termText: {
    flex: 1,
    fontSize: 7.5,
    lineHeight: 1.4,
    fontWeight: 400,
  },
  termBold: {
    fontWeight: 600,
  },
  remarksBox: {
    borderWidth: 1,
    borderColor: THEME.border,
    marginTop: 2,
    marginBottom: 15,
  },
  signatureSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  signatureBox: {
    width: "48%",
    borderWidth: 1,
    borderColor: THEME.border,
  },
  signatureHeader: {
    backgroundColor: THEME.primary,
    color: "#ffffff",
    fontSize: 8,
    fontWeight: 600,
    textAlign: "center",
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: THEME.border,
  },
  signatureBody: {
    height: 50,
  }
});

export const DeliveryNoteDocument = ({ deliveryOrder, headerUrl, footerUrl }: { deliveryOrder: any, headerUrl?: string, footerUrl?: string }) => {
  const client = deliveryOrder.jobOrder?.client || deliveryOrder.jobOrder?.quotation?.enquiry?.client
  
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
        {/* Absolute Header Overlay */}
        {headerUrl ? <Image src={headerUrl} style={styles.headerImage} fixed /> : null}

        {/* Absolute Footer Overlay */}
        {footerUrl ? <Image src={footerUrl} style={styles.footerImage} fixed /> : null}
        
        {/* Content Section */}
        <View style={{ marginTop: 5 }}>
          <View style={styles.infoSection}>
            {/* Left Meta Table */}
            <View style={styles.metaTableLeft}>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, styles.metaLabelDark]}>Delivered to</Text>
                <Text style={[styles.metaValue, styles.metaValueDark]}>{client?.name || "N/A"}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>TRN N°</Text>
                <Text style={styles.metaValue}>{client?.trn || "N/A"}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Address</Text>
                <Text style={styles.metaValue}>{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>E-mail</Text>
                <Text style={styles.metaValue}>{client?.email || "N/A"}</Text>
              </View>
              <View style={[styles.metaRow, styles.metaRowLast]}>
                <Text style={styles.metaLabel}>Phone Number</Text>
                <Text style={styles.metaValue}>{client?.phone || "N/A"}</Text>
              </View>
            </View>

            {/* Right Meta Table */}
            <View style={styles.metaTableRight}>
              <View style={styles.metaRow}>
                <Text style={[styles.metaLabel, { width: "35%" }]}>Delivery Order N°</Text>
                <Text style={[styles.metaValue, styles.metaValueDark, { width: "45%" }]}>{deliveryOrder.doNumber.split(" REV")[0].replace(/-/g, "/")}</Text>
                <Text style={[styles.metaValue, styles.metaValueDark, { width: "20%", borderLeftWidth: 1, borderLeftColor: THEME.border }]}>REV {deliveryOrder.revision || 0}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Date of Issue</Text>
                <Text style={styles.metaValue}>{deliveryOrder.date ? format(new Date(deliveryOrder.date), "dd/MM/yyyy") : "N/A"}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>LPO N°</Text>
                <Text style={styles.metaValue}>{deliveryOrder.jobOrder?.clientPurchaseOrder || "N/A"}</Text>
              </View>
              <View style={styles.metaRow}>
                <Text style={styles.metaLabel}>Job Order N°</Text>
                <Text style={styles.metaValue}>{deliveryOrder.jobOrder?.jobOrderNumber || "N/A"}</Text>
              </View>
              <View style={[styles.metaRow, styles.metaRowLast]}>
                <Text style={styles.metaLabel}>Place of Delivery</Text>
                <Text style={styles.metaValue}>{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</Text>
              </View>
            </View>
          </View>

          {/* Main Items Table */}
          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableHeaderCol, styles.colNo]}>Item N°</Text>
              <Text style={[styles.tableHeaderCol, styles.colDesc]}>Item Description</Text>
              <Text style={[styles.tableHeaderCol, styles.colUnit]}>Unit</Text>
              <Text style={[styles.tableHeaderCol, styles.colPurchased]}>Purchased Quantity</Text>
              <Text style={[styles.tableHeaderCol, styles.colDelivered]}>Quantity Delivered</Text>
              <Text style={[styles.tableHeaderCol, styles.colBalance]}>Balance</Text>
            </View>

            {items.map((item: any, idx: number) => (
              <View key={idx} style={[styles.tableRow, idx === items.length - 1 ? styles.tableRowLast : {}]}>
                <Text style={[styles.tableCol, styles.colNo]}>{idx + 1}</Text>
                <Text style={[styles.tableCol, styles.colDesc]}>{item.description}</Text>
                <Text style={[styles.tableCol, styles.colUnit]}>{item.unit}</Text>
                <Text style={[styles.tableCol, styles.colPurchased]}>{item.purchasedQty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                <Text style={[styles.tableCol, styles.colDelivered]}>{item.deliveredQty.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
                <Text style={[styles.tableCol, styles.colBalance]}>{item.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</Text>
              </View>
            ))}
          </View>

          {/* TERMS AND CONDITIONS */}
          <View style={styles.termsSection}>
            <Text style={styles.termsTitle}>TERMS AND CONDITIONS</Text>
            <View style={styles.termItem}>
              <Text style={styles.termBullet}>o</Text>
              <Text style={styles.termText}><Text style={styles.termBold}>Inspection of Receipt:</Text> All goods must be inspected upon delivery. Any visible damage, missing items, or discrepancies must be reported to RCC in writing within 48 hours. Claims submitted beyond this period may not be accepted.</Text>
            </View>
            <View style={styles.termItem}>
              <Text style={styles.termBullet}>o</Text>
              <Text style={styles.termText}><Text style={styles.termBold}>Retention of Title:</Text> All goods remain the property of RCC until full payment is received, notwithstanding delivery and acceptance by the client.</Text>
            </View>
            <View style={styles.termItem}>
              <Text style={styles.termBullet}>o</Text>
              <Text style={styles.termText}><Text style={styles.termBold}>Packaging and Handling:</Text> Goods are packed with due care. RCC is not liable for damage occurring after handover to the transporter or during client unloading, unless otherwise agreed in writing.</Text>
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
              <Text style={{ padding: 4, fontSize: 8 }}>{deliveryOrder.remarks || ""}</Text>
            </View>
          </View>

          {/* FOOTER SIGNATURES */}
          <View style={{ flexDirection: 'row', marginTop: 30 }}>
            <View style={{ width: '50%', paddingRight: 15 }}>
              <View style={{ border: '1pt solid #000000', minHeight: 96 }}>
                <View style={{ backgroundColor: '#093638', borderBottom: '1pt solid #000000', padding: 4 }}>
                  <Text style={{ color: '#ffffff', fontSize: 10, fontWeight: 'bold', textAlign: 'center' }}>Authorized Signatory</Text>
                </View>
                <View style={{ flexDirection: 'row', padding: 4, alignItems: 'center', flex: 1, backgroundColor: '#ffffff' }}>
                  {deliveryOrder.authorizedBySignature && (
                    <Image src={deliveryOrder.authorizedBySignature} style={{ height: 40, width: 80, objectFit: 'contain' }} />
                  )}
                  {deliveryOrder.authorizedByName && (
                    <View style={{ marginLeft: 6, justifyContent: 'center' }}>
                      <Text style={{ fontSize: 6.5, fontWeight: 'bold', color: '#1e293b' }}>Digitally signed by {deliveryOrder.authorizedByName}</Text>
                      <Text style={{ fontSize: 6, color: '#475569', marginTop: 2 }}>Date: {formatSignatureDate(new Date())}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
            <View style={{ width: '50%', paddingLeft: 15 }}>
              <View style={{ border: '1pt solid #000000', minHeight: 96 }}>
                <View style={{ backgroundColor: '#093638', borderBottom: '1pt solid #000000', padding: 4 }}>
                  <Text style={{ color: '#ffffff', fontSize: 10, fontWeight: 'bold', textAlign: 'center' }}>Client's Full Name, Date & Signature / Stamp</Text>
                </View>
                <View style={{ height: 75 }} />
              </View>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
};
