/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"

// CSS/Style Definitions for react-pdf (native PDF formatting)
const styles = StyleSheet.create({
  page: {
    paddingTop: 85,
    paddingBottom: 75,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
    fontSize: 8,
    color: "#1e293b",
    backgroundColor: "#ffffff",
  },
  headerImage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 71,
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 59,
  },
  docTitleContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  docTitle: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#0f5156",
  },
  metaContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
    gap: 15,
  },
  metaBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#1e293b",
    borderRadius: 0,
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    minHeight: 18,
    alignItems: "center",
  },
  metaRowLast: {
    flexDirection: "row",
    minHeight: 18,
    alignItems: "center",
  },
  metaLabel: {
    width: "35%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "bold",
    padding: 3,
    height: "100%",
    justifyContent: "center",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    textTransform: "uppercase",
  },
  metaValue: {
    width: "65%",
    padding: 3,
    fontSize: 7.5,
    fontWeight: "bold",
    color: "#0f172a",
  },
  metaValueRightCol: {
    width: "50%",
    padding: 3,
    fontSize: 7.5,
    fontWeight: "bold",
    color: "#0f172a",
  },
  metaLabelRightCol: {
    width: "40%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "bold",
    padding: 3,
    height: "100%",
    justifyContent: "center",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    textTransform: "uppercase",
  },
  revCell: {
    width: "10%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 7,
    fontWeight: "bold",
    textAlign: "center",
    paddingVertical: 3,
    borderLeftWidth: 1,
    borderLeftColor: "#1e293b",
    justifyContent: "center",
  },
  table: {
    borderWidth: 1,
    borderColor: "#1e293b",
    marginBottom: 15,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    paddingVertical: 6,
  },
  tableHeaderCol: {
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "bold",
    textTransform: "uppercase",
    paddingHorizontal: 4,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    paddingVertical: 6,
    minHeight: 22,
    alignItems: "center",
  },
  tableRowEven: {
    backgroundColor: "#fafafa",
  },
  colNo: { width: "8%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colDesc: { width: "42%", borderRightWidth: 1, borderRightColor: "#1e293b", paddingHorizontal: 6 },
  colUnit: { width: "10%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colPrice: { width: "13%", textAlign: "right", borderRightWidth: 1, borderRightColor: "#1e293b", paddingRight: 6 },
  colQty: { width: "12%", textAlign: "right", borderRightWidth: 1, borderRightColor: "#1e293b", paddingRight: 6 },
  colAmount: { width: "15%", textAlign: "right", paddingRight: 6 },
  
  colNoHeader: { width: "8%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colDescHeader: { width: "42%", borderRightWidth: 1, borderRightColor: "#1e293b", paddingHorizontal: 6 },
  colUnitHeader: { width: "10%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colPriceHeader: { width: "13%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colQtyHeader: { width: "12%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#1e293b" },
  colAmountHeader: { width: "15%", textAlign: "center" },

  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    backgroundColor: "#17686F",
    minHeight: 18,
    alignItems: "center",
  },
  summaryLabelCell: {
    width: "85%",
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "bold",
    textAlign: "right",
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    textTransform: "uppercase",
  },
  summaryValueCell: {
    width: "15%",
    backgroundColor: "#ffffff",
    color: "#0f172a",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "right",
    paddingRight: 6,
  },
  wordsRow: {
    flexDirection: "row",
    minHeight: 18,
    alignItems: "center",
  },
  wordsLabelCell: {
    width: "15%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 7.5,
    fontWeight: "bold",
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    textTransform: "uppercase",
  },
  wordsValueCell: {
    width: "85%",
    backgroundColor: "#f8fafc",
    color: "#0f172a",
    fontSize: 7.5,
    fontWeight: "bold",
    fontStyle: "italic",
    paddingLeft: 10,
    textTransform: "uppercase",
  },
  bottomSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
    gap: 20,
  },
  leftBottomCol: {
    width: "50%",
  },
  detailsTitle: {
    fontSize: 8,
    fontWeight: "bold",
    color: "#0f172a",
    textTransform: "uppercase",
    marginBottom: 5,
  },
  detailsList: {
    fontSize: 7.5,
    color: "#475569",
    lineHeight: 1.4,
  },
  detailsItem: {
    flexDirection: "row",
    marginBottom: 2,
  },
  bulletPoint: {
    width: 10,
    textAlign: "center",
    fontWeight: "bold",
  },
  detailsTextLabel: {
    color: "#64748b",
    marginRight: 3,
  },
  detailsTextVal: {
    color: "#0f172a",
    fontWeight: "bold",
  },
  remarksBox: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#1e293b",
    padding: 6,
    fontSize: 7,
    fontWeight: "bold",
    color: "#334155",
  },
  signatureContainer: {
    width: "45%",
    borderWidth: 1,
    borderColor: "#1e293b",
    height: 90,
  },
  sigHeader: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    minHeight: 16,
    alignItems: "center",
  },
  sigHeaderCell: {
    width: "50%",
    color: "#ffffff",
    fontSize: 7,
    fontWeight: "bold",
    textAlign: "center",
    textTransform: "uppercase",
  },
  sigHeaderCellLeft: {
    width: "50%",
    color: "#ffffff",
    fontSize: 7,
    fontWeight: "bold",
    textAlign: "center",
    textTransform: "uppercase",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
  },
  sigBody: {
    flex: 1,
    flexDirection: "row",
  },
  sigBodyColLeft: {
    width: "50%",
    borderRightWidth: 1,
    borderRightColor: "#1e293b",
    height: "100%",
  },
  sigBodyColRight: {
    width: "50%",
    height: "100%",
  },
})

interface BrandedQuotationDocumentProps {
  quotation: any
  client: any
  items: any[]
  headerUrl?: string
  footerUrl?: string
  logoUrl?: string
}

export const QuotationDocument = ({
  quotation,
  client,
  items,
  headerUrl,
  footerUrl,
  logoUrl
}: BrandedQuotationDocumentProps) => {
  const subtotal = items.reduce((sum, item) => sum + (item.qty * item.unitPrice), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  const mappedItems = items.map(i => ({
    description: i.name + (i.spec ? ` (${i.spec})` : ""),
    unit: i.unit || "PCS",
    price: i.unitPrice,
    qty: i.qty
  }))

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Absolute Header Overlay */}
        {headerUrl && <Image src={headerUrl} style={styles.headerImage} />}

        {/* Absolute Footer Overlay */}
        {footerUrl && <Image src={footerUrl} style={styles.footerImage} />}

        {/* Document Title Row */}
        <View style={styles.docTitleContainer}>
          <Text style={styles.docTitle}>QUOTATION</Text>
        </View>

        {/* Meta Tables */}
        <View style={styles.metaContainer}>
          {/* Bill To Info */}
          <View style={styles.metaBox}>
            <View style={styles.metaRow}>
              <View style={styles.metaLabel}><Text>Bill to</Text></View>
              <View style={styles.metaValue}><Text>{client?.name}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaLabel}><Text>TRN N°</Text></View>
              <View style={styles.metaValue}><Text>{client?.trn || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaLabel}><Text>Address</Text></View>
              <View style={styles.metaValue}><Text>{client?.address || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaLabel}><Text>E-mail</Text></View>
              <View style={styles.metaValue}><Text>{client?.email || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={styles.metaLabel}><Text>Phone Number</Text></View>
              <View style={styles.metaValue}><Text>{client?.phone || "N/A"}</Text></View>
            </View>
          </View>

          {/* Quotation Doc Info */}
          <View style={styles.metaBox}>
            <View style={styles.metaRow}>
              <View style={styles.metaLabelRightCol}><Text>Quotation N°</Text></View>
              <View style={styles.metaValueRightCol}><Text>{quotation.quotationNumber || quotation.enquiry?.enquiryNumber || quotation.id.substring(0, 8).toUpperCase()}</Text></View>
              <View style={styles.revCell}><Text>{`REV${Math.max(0, quotation.version - 1)}`}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaLabelRightCol}><Text>Date of Issue</Text></View>
              <View style={styles.metaValueRightCol}><Text>{quotation.sentAt ? new Date(quotation.sentAt).toLocaleDateString() : new Date().toLocaleDateString()}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaLabelRightCol}><Text>Version</Text></View>
              <View style={styles.metaValueRightCol}><Text>{`v${quotation.version}`}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={styles.metaLabelRightCol}><Text>Validity</Text></View>
              <View style={styles.metaValueRightCol}><Text>30 Days</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={styles.metaLabelRightCol}><Text>Place of Delivery</Text></View>
              <View style={styles.metaValueRightCol}><Text>{client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398"}</Text></View>
            </View>
          </View>
        </View>

        {/* Items Table */}
        <View style={styles.table}>
          {/* Header Row */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCol, styles.colNoHeader]}>Item N°</Text>
            <Text style={[styles.tableHeaderCol, styles.colDescHeader]}>Item Description</Text>
            <Text style={[styles.tableHeaderCol, styles.colUnitHeader]}>Unit</Text>
            <Text style={[styles.tableHeaderCol, styles.colPriceHeader]}>Unit Price (AED)</Text>
            <Text style={[styles.tableHeaderCol, styles.colQtyHeader]}>Quantity</Text>
            <Text style={[styles.tableHeaderCol, styles.colAmountHeader]}>Amount (AED)</Text>
          </View>

          {/* Rows */}
          {mappedItems.map((item, idx) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 0 ? {} : styles.tableRowEven]} wrap={false}>
              <Text style={styles.colNo}>{idx + 1}</Text>
              <Text style={styles.colDesc}>{item.description}</Text>
              <Text style={styles.colUnit}>{item.unit}</Text>
              <Text style={styles.colPrice}>{item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              <Text style={styles.colQty}>{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
              <Text style={styles.colAmount}>{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
            </View>
          ))}

          {/* Subtotal */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Subtotal Before Tax</Text>
            <Text style={styles.summaryValueCell}>{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>

          {/* VAT */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Tax (VAT 5%)</Text>
            <Text style={styles.summaryValueCell}>{vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>

          {/* Total */}
          <View style={styles.summaryRow} wrap={false}>
            <Text style={styles.summaryLabelCell}>Total Amount After Tax</Text>
            <Text style={styles.summaryValueCell}>{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text>
          </View>

          {/* Words */}
          <View style={styles.wordsRow} wrap={false}>
            <Text style={styles.wordsLabelCell}>Total in Words</Text>
            <Text style={styles.wordsValueCell}>{totalInWords}</Text>
          </View>
        </View>

        {/* Bottom Details & Signatures Area */}
        <View style={styles.bottomSection} wrap={false}>
          {/* Details */}
          <View style={styles.leftBottomCol}>
            <Text style={styles.detailsTitle}>Beneficiary Details</Text>
            <View style={styles.detailsList}>
              <View style={styles.detailsItem}>
                <Text style={styles.bulletPoint}>o</Text>
                <Text style={styles.detailsTextLabel}>Beneficiary Name:</Text>
                <Text style={styles.detailsTextVal}>Jedar Steel Factory LLC</Text>
              </View>
              <View style={styles.detailsItem}>
                <Text style={styles.bulletPoint}>o</Text>
                <Text style={styles.detailsTextLabel}>Bank Name:</Text>
                <Text style={styles.detailsTextVal}>National Bank of Umm Al Quwain</Text>
              </View>
              <View style={styles.detailsItem}>
                <Text style={styles.bulletPoint}>o</Text>
                <Text style={styles.detailsTextLabel}>Account N°:</Text>
                <Text style={styles.detailsTextVal}>0186463292</Text>
              </View>
              <View style={styles.detailsItem}>
                <Text style={styles.bulletPoint}>o</Text>
                <Text style={styles.detailsTextLabel}>Swift Code:</Text>
                <Text style={styles.detailsTextVal}>UMMQAEADXXX</Text>
              </View>
              <View style={styles.detailsItem}>
                <Text style={styles.bulletPoint}>o</Text>
                <Text style={styles.detailsTextLabel}>IBAN N°:</Text>
                <Text style={styles.detailsTextVal}>AE37042000000186463292</Text>
              </View>
            </View>
            <View style={{ marginTop: 8, fontSize: 7, color: "#334155" }}>
              <Text style={{ textAlign: 'center', marginBottom: 6, fontSize: 8, fontWeight: 'bold', textTransform: 'uppercase' }}>Terms and Conditions</Text>
              
              {quotation.paymentTerms && (
                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                  <Text style={{ width: 10, textAlign: 'center' }}>o</Text>
                  <Text><Text style={{ fontWeight: "bold" }}>Payment Terms: </Text>{quotation.paymentTerms}</Text>
                </View>
              )}
              {quotation.deliveryTerms && (
                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                  <Text style={{ width: 10, textAlign: 'center' }}>o</Text>
                  <Text><Text style={{ fontWeight: "bold" }}>Delivery Terms: </Text>{quotation.deliveryTerms}</Text>
                </View>
              )}
              {quotation.leadTime && (
                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                  <Text style={{ width: 10, textAlign: 'center' }}>o</Text>
                  <Text><Text style={{ fontWeight: "bold" }}>Lead Time: </Text>{quotation.leadTime}</Text>
                </View>
              )}
              {quotation.validity && (
                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                  <Text style={{ width: 10, textAlign: 'center' }}>o</Text>
                  <Text><Text style={{ fontWeight: "bold" }}>Validity: </Text>{quotation.validity}</Text>
                </View>
              )}
              {quotation.remarks && (
                <View style={{ flexDirection: 'row', marginBottom: 2 }}>
                  <Text style={{ width: 10, textAlign: 'center' }}>o</Text>
                  <Text style={{ fontWeight: "bold" }}>Remarks:</Text>
                </View>
              )}
              {quotation.remarks && (
                <View style={{ borderWidth: 1, borderColor: "#1e293b", padding: 6, marginTop: 2 }}>
                  {quotation.remarks.split('\n').map((rmk: string, i: number) => (
                    <Text key={i} style={{ marginBottom: 2 }}>- {rmk.trim()}</Text>
                  ))}
                </View>
              )}
            </View>
          </View>

          {/* Signatures */}
          <View style={styles.signatureContainer}>
            <View style={styles.sigHeader}>
              <Text style={styles.sigHeaderCellLeft}>Beneficiary Signature</Text>
              <Text style={styles.sigHeaderCell}>Client's Signature</Text>
            </View>
            <View style={styles.sigBody}>
              <View style={styles.sigBodyColLeft} />
              <View style={styles.sigBodyColRight} />
            </View>
          </View>
        </View>
      </Page>
    </Document>
  )
}
