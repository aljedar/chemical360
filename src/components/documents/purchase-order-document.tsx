/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"

const styles = StyleSheet.create({
  page: {
    paddingTop: 125,
    paddingBottom: 95,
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
    marginBottom: 20,
  },
  metaTableLeft: {
    width: "48%",
    borderWidth: 1,
    borderColor: "#000000",
  },
  metaTableRight: {
    width: "48%",
    borderWidth: 1,
    borderColor: "#000000",
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    minHeight: 18,
    alignItems: "stretch",
  },
  metaRowLast: {
    flexDirection: "row",
    minHeight: 18,
    alignItems: "stretch",
  },
  metaLabelDark: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "bold",
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  },
  metaValueDark: {
    backgroundColor: "#17686F",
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
    backgroundColor: "#17686F",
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
    marginBottom: 15,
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
    textTransform: "uppercase",
    paddingHorizontal: 4,
    paddingVertical: 6,
    borderRightWidth: 1,
    borderRightColor: "#000000",
    justifyContent: "center",
    textAlign: "center",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    minHeight: 20,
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
  colNoHeader: { width: "8%" },
  colDescHeader: { width: "48%", textAlign: "left" },
  colUnitHeader: { width: "10%" },
  colPriceHeader: { width: "12%" },
  colQtyHeader: { width: "10%" },
  colAmountHeader: { width: "12%", borderRightWidth: 0 },
  colNo: { width: "8%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colDesc: { width: "48%", fontSize: 7.5, paddingHorizontal: 6, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "left" },
  colUnit: { width: "10%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colPrice: { width: "12%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "right" },
  colQty: { width: "10%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center" },
  colAmount: { width: "12%", fontSize: 7.5, paddingHorizontal: 4, paddingVertical: 5, textAlign: "right" },
  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#17686F",
    minHeight: 20,
    alignItems: "stretch",
  },
  summaryLabelCell: {
    width: "88%",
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
  },
  wordsRow: {
    flexDirection: "row",
    minHeight: 20,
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
    borderRightColor: "#000000",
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
  },
  beneficiarySection: {
    marginTop: 15,
  },
  beneficiaryTitle: {
    fontSize: 10,
    fontWeight: "normal",
    color: "#000000",
    textTransform: "uppercase",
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
    marginTop: 8,
    minHeight: 45,
  },
  paymentTermsText: {
    fontSize: 7.5,
  },
  signatureContainer: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#000000",
    marginTop: 15,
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

  const formatSignatureDate = (dateVal: any) => {
    try {
      const d = new Date(dateVal);
      const pad = (n: number) => n.toString().padStart(2, '0');
      const yyyy = d.getFullYear();
      const mm = pad(d.getMonth() + 1);
      const dd = pad(d.getDate());
      const hh = pad(d.getHours());
      const min = pad(d.getMinutes());
      const ss = pad(d.getSeconds());
      return `${yyyy}.dots${mm}.${dd} ${hh}:${min}:${ss} +04'00'`;
    } catch (e) {
      return "";
    }
  }

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Absolute Header Overlay */}
        {headerUrl ? <Image src={headerUrl} style={styles.headerImage} fixed /> : null}

        {/* Absolute Footer Overlay */}
        {footerUrl ? <Image src={footerUrl} style={styles.footerImage} fixed /> : null}

        {/* META TABLES CONTAINER */}
        <View style={styles.metaContainer}>
          {/* LEFT TABLE: SUPPLIER DETAILS */}
          <View style={styles.metaTableLeft}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 75, borderRightWidth: 1, borderRightColor: "#ffffff" }]}><Text>Supplier</Text></View>
              <View style={styles.metaValueDark}><Text>{supplier?.name || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>TRN N°</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.trn || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Address</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.address || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>E-mail</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.email || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Phone Number</Text></View>
              <View style={styles.metaValueCell}><Text>{supplier?.phone || "N/A"}</Text></View>
            </View>
          </View>

          {/* RIGHT TABLE: PO METADATA */}
          <View style={styles.metaTableRight}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 90, borderRightWidth: 1, borderRightColor: "#ffffff" }]}><Text>Purchase Order N°</Text></View>
              <View style={styles.metaValueDark}><Text>{po.poNumber}</Text></View>
              <View style={[styles.metaRevDark, { width: 45, backgroundColor: "#17686F", color: "#ffffff", padding: 4, fontWeight: "bold", fontSize: 8, textAlign: "center", borderLeftWidth: 1, borderLeftColor: "#ffffff" }]}><Text>REV{po.revision || 0}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Date of Issue</Text></View>
              <View style={styles.metaValueCell}><Text>{new Date(po.createdAt).toLocaleDateString("en-GB")}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Job Order N°</Text></View>
              <View style={styles.metaValueCell}><Text>{po.jobOrder?.jobOrderNumber || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Project</Text></View>
              <View style={styles.metaValueCell}><Text>{po.project || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Delivery Date</Text></View>
              <View style={styles.metaValueCell}><Text>{po.deliveryDate ? new Date(po.deliveryDate).toLocaleDateString("en-GB") : "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Place of Delivery</Text></View>
              <View style={styles.metaValueCell}><Text>{po.deliveryPlace || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398"}</Text></View>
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

          {/* TOTALS */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Subtotal Before Tax</Text>
            <Text style={styles.summaryValueCell}>{formatNum(subtotal)}</Text>
          </View>
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Tax (VAT 5%)</Text>
            <Text style={styles.summaryValueCell}>{formatNum(tax)}</Text>
          </View>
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

        {/* TERMS AND CONDITIONS */}
        <View style={styles.beneficiarySection} wrap={false}>
          <Text style={styles.beneficiaryTitle}>Terms and Conditions</Text>
          {po.paymentTerms && (
            <View style={styles.beneficiaryItem}>
              <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
              <Text style={styles.beneficiaryLabel}>Payment Terms:</Text>
              <Text style={styles.beneficiaryValue}>{po.paymentTerms}</Text>
            </View>
          )}
          {po.deliveryTerms && (
            <View style={styles.beneficiaryItem}>
              <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
              <Text style={styles.beneficiaryLabel}>Delivery Terms:</Text>
              <Text style={styles.beneficiaryValue}>{po.deliveryTerms}</Text>
            </View>
          )}
          {po.leadTime && (
            <View style={styles.beneficiaryItem}>
              <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
              <Text style={styles.beneficiaryLabel}>Lead Time:</Text>
              <Text style={styles.beneficiaryValue}>{po.leadTime}</Text>
            </View>
          )}
        </View>

        {/* BENEFICIARY DETAILS */}
        <View style={styles.beneficiarySection} wrap={false}>
          <Text style={styles.beneficiaryTitle}>Beneficiary Details</Text>
          <View style={styles.beneficiaryItem}>
            <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
            <Text style={styles.beneficiaryLabel}>Beneficiary Name:</Text>
            <Text style={styles.beneficiaryValue}>Jedar Steel Factory LLC</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
            <Text style={styles.beneficiaryLabel}>Bank Name:</Text>
            <Text style={styles.beneficiaryValue}>The National Bank of Ras Al Khaimah (P.S.C.)</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
            <Text style={styles.beneficiaryLabel}>Account N°:</Text>
            <Text style={styles.beneficiaryValue}>0573646683001</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
            <Text style={styles.beneficiaryLabel}>Swift Code:</Text>
            <Text style={styles.beneficiaryValue}>NRAKAEAK</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
            <Text style={styles.beneficiaryLabel}>IBAN N°:</Text>
            <Text style={styles.beneficiaryValue}>AE82 0400 0005 7364 6683 001</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={[styles.beneficiaryBullet, { fontFamily: "Helvetica" }]}>o</Text>
            <Text style={styles.beneficiaryLabel}>Remarks:</Text>
            <Text style={styles.beneficiaryValue}>-</Text>
          </View>
        </View>

        {/* REMARKS BOX */}
        {po.generalRemarks && (
          <View style={styles.paymentTermsBox} wrap={false}>
            <Text style={{ fontSize: 7.5, color: "#000000", marginBottom: 3 }}>Remarks:</Text>
            {po.generalRemarks.split('\n').map((line: string, i: number) => (
              <Text key={i} style={styles.paymentTermsText}>{line}</Text>
            ))}
          </View>
        )}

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
                  <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                    <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {po.authorizedBy}</Text>
                    <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(po.createdAt)}</Text>
                  </View>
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
                  <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                    <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {po.approvedBy}</Text>
                    <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(po.createdAt)}</Text>
                  </View>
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
