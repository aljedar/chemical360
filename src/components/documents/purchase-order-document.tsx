/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image, Svg, Path } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"
import { registerPdfFonts } from "@/lib/pdf-fonts"

registerPdfFonts()

const styles = StyleSheet.create({
  page: {
    paddingTop: 125,
    paddingBottom: 95,
    paddingHorizontal: 40,
    fontFamily: "Calibri",
    fontWeight: "light",
    fontSize: 8,
    color: "#000000",
    backgroundColor: "#ffffff",
  },
  headerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 595,
    height: 82,
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 595,
    height: 79,
  },
  watermark: {
    position: "absolute",
    top: "30%",
    left: "25%",
    width: "50%",
    opacity: 0.07,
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
    color: "#0f5156",
    letterSpacing: 0.5,
  },
  headerRow: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  metaTable: {
    width: "50%",
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    minHeight: 16,
    alignItems: "center",
  },
  metaRowLast: {
    flexDirection: "row",
    minHeight: 16,
    alignItems: "center",
  },
  metaLabelDark: {
    width: "35%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    padding: 4,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#ffffff",
  },
  metaValueDark: {
    width: "45%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    padding: 4,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#ffffff",
  },
  metaRevDark: {
    width: "20%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    padding: 4,
    textAlign: "center",
  },
  metaLabelWhite: {
    width: "35%",
    fontSize: 8,
    padding: 4,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
  },
  metaValueWhite: {
    width: "65%",
    fontSize: 8,
    padding: 4,
    textAlign: "center",
  },
  metaValueWhiteLink: {
    width: "65%",
    fontSize: 8,
    padding: 4,
    textAlign: "center",
    color: "#17686F",
    textDecoration: "underline",
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#1e293b",
    marginBottom: 15,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    alignItems: "stretch",
  },
  tableHeaderCol: {
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "normal",
    textTransform: "uppercase",
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    minHeight: 22,
    alignItems: "stretch",
  },
  tableRowEven: {
    backgroundColor: "#fafafa",
  },
  colNo: { width: "8%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b", paddingVertical: 6 },
  colDesc: { width: "42%", borderRightWidth: 1, borderRightColor: "#1e293b", paddingHorizontal: 6, paddingVertical: 6 },
  colUnit: { width: "10%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b", paddingVertical: 6 },
  colPrice: { width: "13%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b", paddingVertical: 6 },
  colQty: { width: "12%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b", paddingVertical: 6 },
  colAmount: { width: "15%", textAlign: "center", paddingVertical: 6 },
  
  colNoHeader: { width: "8%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colDescHeader: { width: "42%", borderRightWidth: 1, borderRightColor: "#1e293b", paddingHorizontal: 6, textAlign: "center" },
  colUnitHeader: { width: "10%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colPriceHeader: { width: "13%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colQtyHeader: { width: "12%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colAmountHeader: { width: "15%", textAlign: "center" },

  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    backgroundColor: "#17686F",
    minHeight: 20,
    alignItems: "stretch",
  },
  summaryLabelCell: {
    width: "85%",
    color: "#ffffff",
    fontWeight: "normal",
    fontSize: 8,
    textAlign: "center",
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    paddingVertical: 4,
  },
  summaryValueCell: {
    width: "15%",
    color: "#1e293b",
    backgroundColor: "#ffffff",
    fontWeight: "normal",
    fontSize: 8,
    textAlign: "center",
    paddingVertical: 4,
  },
  wordsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    minHeight: 20,
  },
  wordsLabelCell: {
    width: "35%",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontWeight: "normal",
    fontSize: 8,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    paddingVertical: 4,
  },
  wordsValueCell: {
    width: "65%",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontWeight: "normal",
    fontSize: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    textAlign: "center",
  },
  beneficiarySection: {
    marginTop: 5,
  },
  beneficiaryTitle: {
    fontSize: 9,
    fontWeight: "bold",
    color: "#1e293b",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  beneficiaryItem: {
    flexDirection: "row",
    marginBottom: 2,
    paddingLeft: 5,
  },
  beneficiaryBullet: {
    width: 10,
    fontSize: 8,
  },
  beneficiaryLabel: {
    width: 100,
    fontSize: 7.5,
    fontWeight: "bold",
  },
  beneficiaryValue: {
    flex: 1,
    fontSize: 7.5,
    color: "#1e293b",
  },
  paymentTermsBox: {
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 6,
    marginTop: 8,
    minHeight: 45,
  },
  customPaymentTermsBox: {
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 6,
    marginTop: 8,
    marginBottom: 8,
  },
  paymentTermsText: {
    fontSize: 7.5,
    fontStyle: "italic",
  },
  signatureContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#1e293b",
    marginTop: 15,
  },
  signatureHeaderCell: {
    width: "50%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 7.5,
    textAlign: "center",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
  },
  signatureLeftHeader: {
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
  },
  signatureAreaRow: {
    flexDirection: "row",
    height: 55,
  },
  signatureBoxLeft: {
    width: "50%",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
  },
  signatureBoxRight: {
    width: "50%",
  },
  pageNumber: {
    position: "absolute",
    bottom: 20,
    right: 40,
    fontSize: 7,
    color: "#ffffff",
  }
})

interface PurchaseOrderDocumentProps {
  po: any
  headerUrl?: string
  footerUrl?: string
  logoUrl?: string
}

export const PurchaseOrderDocument = ({ po, headerUrl, footerUrl, logoUrl }: PurchaseOrderDocumentProps) => {
  const supplier = po.supplier
  const items = po.items?.map((i: any) => ({
    description: i.description || i.itemMaster?.description || "Unknown",
    unit: i.unit || i.itemMaster?.unit || "PCS",
    price: i.unitCost,
    qty: i.qty
  })) || []

  const subtotal = items.reduce((sum: number, i: any) => sum + (i.price * i.qty), 0)
  const tax = subtotal * 0.05
  const total = po.totalCost || (subtotal + tax)

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  const formatNum = (num: number) => num.toLocaleString('en-US', { minimumFractionDigits: 2 }).replace(/,/g, ' ')

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Absolute Header Overlay */}
        {headerUrl ? <Image src={headerUrl} style={styles.headerImage} fixed /> : null}

        {/* Absolute Footer Overlay */}
        {footerUrl ? <Image src={footerUrl} style={styles.footerImage} fixed /> : null}

        {/* Background Watermark Removed per user request */}

        {/* Header Section */}
        <View style={styles.headerRow}>
          {/* JSF Info Left */}
          <View style={{ width: "45%", display: "flex", flexDirection: "column", gap: 10 }}>
            <Text style={{ fontSize: 16, color: "#1e293b", fontFamily: "Helvetica-Bold" }}>Jedar Steel Factory <Text style={{ fontSize: 10 }}>®</Text></Text>
            
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Svg viewBox="0 0 24 24" width="10" height="10">
                <Path fill="#17686F" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
              </Svg>
              <Text style={{ fontSize: 8, color: "#1e293b" }}>Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates</Text>
            </View>
            
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Svg viewBox="0 0 24 24" width="10" height="10">
                <Path fill="#17686F" d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
              </Svg>
              <Text style={{ fontSize: 8, color: "#0284c7", textDecoration: "underline" }}>info@jsf.ae</Text>
            </View>
            
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Svg viewBox="0 0 24 24" width="10" height="10">
                <Path fill="#17686F" d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z" />
              </Svg>
              <Text style={{ fontSize: 8, color: "#1e293b" }}>+971 56 225 9998</Text>
            </View>
          </View>

          {/* Meta Table Right */}
          <View style={styles.metaTable}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelDark}>LPO N°</Text>
              <Text style={styles.metaValueDark}>{po.poNumber}</Text>
              <Text style={styles.metaRevDark}>REV{po.revision || 0}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Date of Issue</Text>
              <Text style={styles.metaValueWhite}>{new Date(po.createdAt).toLocaleDateString("en-GB")}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Company</Text>
              <Text style={styles.metaValueWhite}>{supplier?.name || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>TRN N°</Text>
              <Text style={styles.metaValueWhite}>{supplier?.trn || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Address</Text>
              <Text style={styles.metaValueWhite}>{supplier?.address || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>E-mail</Text>
              <Text style={styles.metaValueWhiteLink}>{supplier?.email || "N/A"}</Text>
            </View>
            <View style={styles.metaRowLast}>
              <Text style={styles.metaLabelWhite}>Phone Number</Text>
              <Text style={styles.metaValueWhite}>{supplier?.phone || "N/A"}</Text>
            </View>
          </View>
        </View>

        {/* ITEMS TABLE */}
        <View style={styles.table}>
          {/* TABLE HEADER */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCol, styles.colNoHeader]}>Item N°</Text>
            <Text style={[styles.tableHeaderCol, styles.colDescHeader]}>Item Description</Text>
            <Text style={[styles.tableHeaderCol, styles.colUnitHeader]}>Unit</Text>
            <Text style={[styles.tableHeaderCol, styles.colPriceHeader]}>Unit Price (AED)</Text>
            <Text style={[styles.tableHeaderCol, styles.colQtyHeader]}>Quantity</Text>
            <Text style={[styles.tableHeaderCol, styles.colAmountHeader]}>Amount (AED)</Text>
          </View>

          {/* TABLE ROWS */}
          {items.map((item: any, idx: number) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 0 ? {} : styles.tableRowEven]} wrap={false}>
              <Text style={styles.colNo}>{idx + 1}</Text>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colUnit}>{item.unit}</Text>
              <Text style={styles.colPrice}>{formatNum(item.price)}</Text>
              <Text style={styles.colQty}>{formatNum(item.qty)}</Text>
              <Text style={styles.colAmount}>{formatNum(item.price * item.qty)}</Text>
            </View>
          ))}

          {/* SUBTOTAL */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Subtotal Before Tax</Text>
            <Text style={styles.summaryValueCell}>{formatNum(subtotal)}</Text>
          </View>

          {/* TAX */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Tax (VAT 5%)</Text>
            <Text style={styles.summaryValueCell}>{formatNum(tax)}</Text>
          </View>

          {/* TOTALS */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Total Amount After Tax</Text>
            <Text style={styles.summaryValueCell}>{formatNum(total)}</Text>
          </View>

          {/* TOTAL IN WORDS */}
          <View style={styles.wordsRow} wrap={false}>
            <View style={styles.wordsLabelCell}><Text>Total in Words</Text></View>
            <View style={styles.wordsValueCell}><Text>{totalInWords}</Text></View>
          </View>
        </View>

        {/* TERMS & CONDITIONS SECTION */}
        <View style={[styles.beneficiarySection, { marginTop: 15 }]} wrap={false}>
          <Text style={[styles.beneficiaryTitle, { fontSize: 11, textAlign: "center", marginBottom: 10 }]}>TERMS AND CONDITIONS</Text>
          {po.paymentTerms && (
            <View style={styles.beneficiaryItem}>
              <Text style={styles.beneficiaryBullet}>o</Text>
              <Text style={styles.beneficiaryLabel}>Payment Terms:</Text>
              <Text style={styles.beneficiaryValue}>{po.paymentTerms}</Text>
            </View>
          )}
          {po.deliveryTerms && (
            <View style={styles.beneficiaryItem}>
              <Text style={styles.beneficiaryBullet}>o</Text>
              <Text style={styles.beneficiaryLabel}>Delivery Terms:</Text>
              <Text style={styles.beneficiaryValue}>{po.deliveryTerms}</Text>
            </View>
          )}
          {po.leadTime && (
            <View style={styles.beneficiaryItem}>
              <Text style={styles.beneficiaryBullet}>o</Text>
              <Text style={styles.beneficiaryLabel}>Lead Time:</Text>
              <Text style={styles.beneficiaryValue}>{po.leadTime}</Text>
            </View>
          )}
        </View>

        {/* GENERAL REMARKS BOX */}
        {po.generalRemarks && (
          <View wrap={false}>
            <View style={[styles.beneficiaryItem, { marginTop: 10, marginBottom: 5 }]}>
              <Text style={styles.beneficiaryBullet}>o</Text>
              <Text style={styles.beneficiaryLabel}>Remarks:</Text>
            </View>
            <View style={[styles.paymentTermsBox, { minHeight: 40 }]}>
              {po.generalRemarks.split('\n').map((line: string, i: number) => (
                <Text key={i} style={styles.paymentTermsText}>{line}</Text>
              ))}
            </View>
          </View>
        )}

        {/* SIGNATURE CONTAINER */}
        <View style={styles.signatureContainer} wrap={false}>
          <View style={{ flexDirection: "row", width: "100%" }}>
            <View style={[styles.signatureBoxLeft]}>
              <View style={[styles.signatureHeaderCell, { width: "100%", borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Prepared by</Text></View>
              <View style={{ height: 50, padding: 5 }}><Text style={{fontSize: 8}}>{po.authorizedBy || ""}</Text></View>
            </View>
            <View style={[styles.signatureBoxRight]}>
              <View style={[styles.signatureHeaderCell, { width: "100%" }]}><Text>Approved by</Text></View>
              <View style={{ height: 50, padding: 5 }}><Text style={{fontSize: 8}}>{po.approvedBy || ""}</Text></View>
            </View>
          </View>
        </View>

        {/* BRANDED FOOTER IMAGE */}
        {footerUrl && <Image src={footerUrl} style={styles.footerImage} fixed />}

        {/* PAGE NUMBER */}
        <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => (
          `Page ${pageNumber} of ${totalPages}`
        )} />
      </Page>
    </Document>
  )
}
