/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatSignatureDate } from "@/lib/utils/format-signature-date";
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image, Svg, Path, Circle } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"

const styles = StyleSheet.create({
  page: {
    paddingTop: 100,
    paddingBottom: 85,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontWeight: "normal",
    fontSize: 8,
    color: "#000000",
    backgroundColor: "#ffffff",
  },
  headerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 595,
    height: 79,
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 595,
    height: 82,
  },
  metaContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  companyName: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 8,
    color: "#000000",
  },
  companyDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  companyDetailText: {
    fontSize: 8,
    color: "#000000",
    marginLeft: 6,
  },
  metaTableLeft: {
    width: "48%",
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    // FIX: was missing borderBottomWidth — meta table had no bottom border
    borderBottomWidth: 1,
    borderColor: "#000000",
  },
  metaTableRight: {
    width: "48%",
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    // FIX: was missing borderBottomWidth — meta table had no bottom border
    borderBottomWidth: 1,
    borderColor: "#000000",
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    
    alignItems: "stretch",
  },
  metaRowLast: {
    flexDirection: "row",
    
    alignItems: "stretch",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
  },
  metaLabelDark: {
    backgroundColor: "#07292A",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "bold",
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  },
  metaValueDark: {
    backgroundColor: "#07292A",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "bold",
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
    flex: 1,
  },
  metaRevDark: {
    backgroundColor: "#07292A",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "bold",
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  },
  metaLabelCell: {
    backgroundColor: "#ffffff",
    color: "#000000",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "normal",
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  },
  metaValueCell: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    color: "#000000",
    fontSize: 8,
    fontWeight: "normal",
    justifyContent: "center",
    textAlign: "center",
    flex: 1,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#000000",
    marginBottom: 10,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    alignItems: "stretch",
  },
  tableHeaderCol: {
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "bold",
    paddingHorizontal: 4,
    paddingVertical: 6,
    textAlign: "center",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    
    alignItems: "stretch",
  },
  tableRowEven: {
    backgroundColor: "#f8fafc",
  },
  tableCol: {
    fontSize: 7.5,
    paddingHorizontal: 4,
    paddingVertical: 5,
    borderRightWidth: 1,
    borderRightColor: "#000000",
    justifyContent: "center",
    textAlign: "center",
  },
  colNoHeader: { width: "8%", borderRightWidth: 1, borderRightColor: "#000000", justifyContent: "center" },
  colDescHeader: { width: "48%", borderRightWidth: 1, borderRightColor: "#000000", justifyContent: "center" },
  colUnitHeader: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", justifyContent: "center" },
  colPriceHeader: { width: "12%", borderRightWidth: 1, borderRightColor: "#000000", justifyContent: "center" },
  colQtyHeader: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", justifyContent: "center" },
  colAmountHeader: { width: "12%", justifyContent: "center" },
  colNo: { width: "8%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colDesc: { width: "48%", fontSize: 7.5, paddingHorizontal: 6, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colUnit: { width: "10%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colPrice: { width: "12%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "right" },
  colQty: { width: "10%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colAmount: { width: "12%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, textAlign: "right" },
  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#17686F",
    
    alignItems: "stretch",
  },
  summaryLabelCell: {
    width: "88%",
    // FIX: was color:"#17686F" (teal text on teal background = invisible)
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 8,
    textAlign: "center",
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "#000000",
    paddingVertical: 4,
  },
  summaryValueCell: {
    width: "12%",
    backgroundColor: "#ffffff",
    color: "#000000",
    fontWeight: "normal",
    fontSize: 8,
    textAlign: "right",
    paddingRight: 4,
    paddingVertical: 4,
    // FIX: was missing borderRightWidth — rightmost value cell had no right border
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  wordsRow: {
    flexDirection: "row",
    
    alignItems: "stretch",
  },
  wordsLabelCell: {
    width: "35%",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRightWidth: 1,
    borderRightColor: "#ffffff",
    // FIX: add borderBottom to close the table bottom edge on this cell
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    textAlign: "center",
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
    // FIX: add borders to close the bottom-right corner of the table
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  beneficiarySection: {
    marginTop: 8,
  },
  beneficiaryTitle: {
    fontSize: 10,
    fontWeight: "normal",
    color: "#000000",
    marginBottom: 6,
  },
  beneficiaryItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 3,
  },
  beneficiaryBullet: {
    width: 10,
    fontSize: 8,
    color: "#000000",
  },
  beneficiaryLabel: {
    width: 100,
    fontSize: 7.5,
    fontWeight: "bold",
    color: "#000000",
  },
  beneficiaryValue: {
    flex: 1,
    fontSize: 7.5,
    color: "#000000",
  },
  paymentTermsBox: {
    borderWidth: 1,
    borderColor: "#000000",
    padding: 6,
    marginTop: 5,
    
  },
  paymentTermsText: {
    fontSize: 7.5,
  },
  signatureContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#000000",
    marginTop: 10,
  },
  signatureHeaderCell: {
    width: "50%",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontWeight: "bold",
    fontSize: 8,
    textAlign: "center",
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
  },
  signatureLeftHeader: {
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  signatureAreaRow: {
    flexDirection: "row",
    height: 55,
  },
  signatureBoxLeft: {
    width: "50%",
    borderRightWidth: 1,
    borderRightColor: "#000000",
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
  sealUrl?: string
}

export const PurchaseOrderDocument = ({ po, headerUrl, footerUrl, logoUrl, sealUrl }: PurchaseOrderDocumentProps) => {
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

        {/* META TABLES CONTAINER */}
        <View style={styles.metaContainer}>
          {/* LEFT: COMPANY DETAILS */}
          <View style={{ width: "48%", paddingTop: 5 }}>
            <Text style={styles.companyName}>Jedar Steel Factory ®</Text>
            
            <View style={styles.companyDetailRow}>
              <Svg width="12" height="12" viewBox="0 0 24 24">
                <Circle cx="12" cy="12" r="12" fill="#17686F" />
                <Path d="M12 6.5c-1.93 0-3.5 1.57-3.5 3.5 0 2.62 3.5 6.5 3.5 6.5s3.5-3.88 3.5-6.5c0-1.93-1.57-3.5-3.5-3.5zm0 4.75c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25z" fill="#ffffff" />
              </Svg>
              <Text style={styles.companyDetailText}>Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates</Text>
            </View>

            <View style={styles.companyDetailRow}>
              <Svg width="12" height="12" viewBox="0 0 24 24">
                <Circle cx="12" cy="12" r="12" fill="#17686F" />
                <Path d="M17.5 8h-11c-.83 0-1.5.67-1.5 1.5v5c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-5c0-.83-.67-1.5-1.5-1.5zm-5.5 4l-4.5-3h9l-4.5 3z" fill="#ffffff" />
              </Svg>
              <Text style={styles.companyDetailText}>info@jsf.ae</Text>
            </View>

            <View style={styles.companyDetailRow}>
              <Svg width="12" height="12" viewBox="0 0 24 24">
                <Circle cx="12" cy="12" r="12" fill="#17686F" />
                <Path d="M15.5 13.5c-.6 0-1.2-.1-1.7-.3-.2-.1-.4 0-.5.2l-1.1 1.1c-1.6-.8-2.9-2.1-3.7-3.7l1.1-1.1c.1-.1.2-.3.2-.5-.2-.5-.3-1.1-.3-1.7 0-.3-.3-.6-.6-.6h-1.9c-.3 0-.6.3-.6.6 0 5 4 9 9 9 .3 0 .6-.3.6-.6v-1.9c0-.3-.3-.6-.6-.6z" fill="#ffffff" />
              </Svg>
              <Text style={styles.companyDetailText}>+971 56 225 9998</Text>
            </View>
          </View>

          {/* RIGHT TABLE: PO METADATA (Combined with Supplier details) */}
          <View style={styles.metaTableRight}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 90, borderRightWidth: 1, borderRightColor: "#ffffff" }]}><Text>LPO N°</Text></View>
              <View style={styles.metaValueDark}><Text>{po.poNumber}</Text></View>
              <View style={[styles.metaRevDark, { width: 45, backgroundColor: "#07292A", color: "#ffffff", padding: 4, fontWeight: "bold", fontSize: 8, textAlign: "center", borderLeftWidth: 1, borderLeftColor: "#ffffff" }]}><Text>REV{po.revision || 0}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Date of Issue</Text></View>
              <View style={styles.metaValueCell}><Text>{new Date(po.createdAt).toLocaleDateString("en-GB")}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Company</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.name || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>TRN N°</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.trn || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Address</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.address || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>E-mail</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.email || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Phone Number</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.phone || "N/A"}</Text></View>
            </View>
          </View>
        </View>

        {/* ITEMS TABLE */}
        <View style={styles.table}>
          {/* TABLE HEADER */}
          <View style={styles.tableHeader}>
            <View style={styles.colNoHeader}><Text style={styles.tableHeaderCol}>Item N°</Text></View>
            <View style={styles.colDescHeader}><Text style={styles.tableHeaderCol}>Item Description</Text></View>
            <View style={styles.colUnitHeader}><Text style={styles.tableHeaderCol}>Unit</Text></View>
            <View style={styles.colPriceHeader}><Text style={styles.tableHeaderCol}>Unit Price (AED)</Text></View>
            <View style={styles.colQtyHeader}><Text style={styles.tableHeaderCol}>Quantity</Text></View>
            <View style={styles.colAmountHeader}><Text style={styles.tableHeaderCol}>Amount (AED)</Text></View>
          </View>

          {/* TABLE ROWS */}
          {items.map((item: any, idx: number) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 0 ? {} : styles.tableRowEven]} wrap={false}>
              <View style={styles.colNo}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{idx + 1}</Text></View>
              <View style={styles.colDesc}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.description}</Text></View>
              <View style={styles.colUnit}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.unit}</Text></View>
              <View style={styles.colPrice}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{formatNum(item.price)}</Text></View>
              <View style={styles.colQty}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{formatNum(item.qty)}</Text></View>
              <View style={styles.colAmount}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{formatNum(item.price * item.qty)}</Text></View>
            </View>
          ))}

          {/* TOTALS */}
          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Subtotal Before Tax</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{formatNum(subtotal)}</Text></View>
          </View>
          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Tax (VAT 5%)</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{formatNum(tax)}</Text></View>
          </View>
          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total Amount After Tax</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{formatNum(total)}</Text></View>
          </View>

          {/* TOTAL IN WORDS */}
          <View style={styles.wordsRow} wrap={false}>
            <View style={[styles.wordsLabelCell, {justifyContent: "center", alignItems: "center"}]}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total in Words</Text></View>
            <View style={[styles.wordsValueCell, {justifyContent: "center"}]}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>{totalInWords}</Text></View>
          </View>
        </View>

        {/* TERMS & REMARKS */}
        {(po.paymentTerms || po.deliveryTerms || po.leadTime || po.generalRemarks) ? (
          <View style={{ marginTop: 15 }} wrap={false}>
            <Text style={{ fontSize: 10, fontWeight: "bold", color: "#000000", textAlign: "center", marginBottom: 15 }}>TERMS AND CONDITIONS</Text>
            
            {po.paymentTerms && (
              <View style={{ flexDirection: "row", marginBottom: 4 }}>
                <Text style={{ width: 15, fontSize: 8, fontFamily: "Helvetica" }}>o</Text>
                <Text style={{ fontSize: 8 }}><Text style={{ fontWeight: "bold" }}>Payment Terms: </Text>{po.paymentTerms}</Text>
              </View>
            )}
            
            {po.deliveryTerms && (
              <View style={{ flexDirection: "row", marginBottom: 4 }}>
                <Text style={{ width: 15, fontSize: 8, fontFamily: "Helvetica" }}>o</Text>
                <Text style={{ fontSize: 8 }}><Text style={{ fontWeight: "bold" }}>Delivery Terms: </Text>{po.deliveryTerms}</Text>
              </View>
            )}
            
            {po.leadTime && (
              <View style={{ flexDirection: "row", marginBottom: 4 }}>
                <Text style={{ width: 15, fontSize: 8, fontFamily: "Helvetica" }}>o</Text>
                <Text style={{ fontSize: 8 }}><Text style={{ fontWeight: "bold" }}>Lead Time: </Text>{po.leadTime}</Text>
              </View>
            )}
            
            {po.generalRemarks && (
              <>
                <View style={{ flexDirection: "row", marginBottom: 4 }}>
                  <Text style={{ width: 15, fontSize: 8, fontFamily: "Helvetica" }}>o</Text>
                  <Text style={{ fontSize: 8, fontWeight: "bold" }}>Remarks:</Text>
                </View>
                <View style={{ borderWidth: 1, borderColor: "#000000", padding: 8, marginLeft: 15, marginTop: 2 }}>
                  {po.generalRemarks.split('\n').map((line: string, i: number) => (
                    <Text key={i} style={{ fontSize: 8, marginBottom: 3, paddingLeft: 10 }}>-   {line}</Text>
                  ))}
                </View>
              </>
            )}
          </View>
        ) : null}

        {/* SIGNATURE CONTAINER */}
        <View style={styles.signatureContainer} wrap={false}>
          <View style={{ flexDirection: "row", width: "100%" }}>
            <View style={[styles.signatureBoxLeft]}>
              <View style={[styles.signatureHeaderCell, { width: "100%", borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Prepared by</Text></View>
              {po.authorizedBy ? (
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 4, height: 50 }}>
                  {po.authorizedBySignature ? (
                    <Image src={po.authorizedBySignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
                  ) : null}
                  {po?.authorizedBy ? (
                    <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                      <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {po.authorizedBy}</Text>
                      <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(po.createdAt)}</Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={{ height: 50 }} />
              )}
            </View>
            <View style={[styles.signatureBoxRight]}>
              <View style={[styles.signatureHeaderCell, { width: "100%" }]}><Text>Approved by</Text></View>
              {po.approvedBy ? (
                <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 4, height: 50 }}>
                  {po.approvedBySignature ? (
                    <Image src={po.approvedBySignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
                  ) : null}
                  {po?.approvedBy ? (
                    <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                      <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {po.approvedBy}</Text>
                      <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(po.createdAt)}</Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={{ height: 50 }} />
              )}
            </View>
            {/* STAMP OVERLAY */}
            {sealUrl ? (
              <Image 
                src={sealUrl} 
                style={{ 
                  position: "absolute", 
                  top: "20%", 
                  left: "50%", 
                  width: 60, 
                  height: 60, 
                  marginLeft: -30,
                  opacity: 0.9,
                }} 
              />
            ) : null}
          </View>
        </View>

        {/* PAGE NUMBER */}
        <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => (
          `Page ${pageNumber} of ${totalPages}`
        )} />
      </Page>
    </Document>
  )
}
