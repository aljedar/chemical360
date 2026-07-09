/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatSignatureDate } from "@/lib/utils/format-signature-date";
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image, Svg, Path, Circle } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"




// ─── BORDER FIX NOTE ────────────────────────────────────────────────────────
// @react-pdf/renderer does NOT support border-collapse.
// Every outer container must declare ALL 4 border sides explicitly.
// Every cell declares borderRight + borderBottom; the outer container
// supplies the top and left edges. This prevents double-borders and gaps.
// ─────────────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    paddingTop: 125,
    paddingBottom: 95,
    paddingHorizontal: 40,
    fontFamily: "Helvetica",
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
    height: 107,
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 595,
    height: 82,
  },
  watermark: {
    position: "absolute",
    top: "30%",
    left: "25%",
    width: "50%",
    opacity: 0.07,
  },
  headerRow: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  // ── Meta table (top-right info block) ──────────────────────────────────────
  // FIX: was missing borderRightWidth and borderBottomWidth on container.
  // The container provides top+left+right outer edges; cells add bottom borders.
  metaTable: {
    width: "50%",
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#000000",
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  metaRowLast: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  metaLabelDark: {
    width: "35%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#07292A",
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
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#07292A",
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
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    padding: 4,
    textAlign: "center",
  },
  metaLabelWhite: {
    width: "35%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    fontSize: 8,
    padding: 4,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  metaValueWhite: {
    width: "65%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    fontSize: 8,
    padding: 4,
    textAlign: "center",
  },
  metaValueWhiteLink: {
    width: "65%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    fontSize: 8,
    padding: 4,
    textAlign: "center",
    color: "#0284c7",
    textDecoration: "underline",
  },

  // ── Items table ────────────────────────────────────────────────────────────
  // FIX: was missing borderRightWidth and borderBottomWidth on container.
  table: {
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#000000",
    marginBottom: 20,
  },
  // FIX: was missing borderBottomWidth — header row bottom line was absent.
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: "#17686F",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    alignItems: "stretch",
  },
  tableHeaderCell: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
  },
  tableDataRow: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: "#ffffff",
  },
  // Each cell: right + bottom border only (container provides top+left outer edge)
  col1:       { width: "10%", borderBottomWidth: 1, borderBottomColor: "#000000", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col2:       { width: "40%", borderBottomWidth: 1, borderBottomColor: "#000000", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col3:       { width: "10%", borderBottomWidth: 1, borderBottomColor: "#000000", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col4:       { width: "15%", borderBottomWidth: 1, borderBottomColor: "#000000", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col5:       { width: "10%", borderBottomWidth: 1, borderBottomColor: "#000000", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col6:       { width: "15%", borderBottomWidth: 1, borderBottomColor: "#000000", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },

  col1Header: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col2Header: { width: "40%", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col3Header: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col4Header: { width: "15%", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col5Header: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },
  col6Header: { width: "15%", borderRightWidth: 1, borderRightColor: "#000000", textAlign: "center", padding: 4 },

  summaryRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  summaryLabelCell: {
    width: "85%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#000000",
    padding: 4,
  },
  summaryValueCell: {
    width: "15%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    borderRightWidth: 1,
    borderRightColor: "#000000",
    backgroundColor: "#ffffff",
    color: "#000000",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
    padding: 4,
  },

  wordsRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  wordsLabelCell: {
    width: "30%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#ffffff",
    padding: 4,
  },
  wordsValueCell: {
    width: "70%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    borderRightWidth: 1,
    borderRightColor: "#000000",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
    padding: 4,
  },

  termsTitle: {
    fontSize: 12,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 12,
    textTransform: "uppercase",
  },
  termsList: {
    marginBottom: 15,
    paddingHorizontal: 20,
  },
  termItem: {
    flexDirection: "row",
    marginBottom: 5,
    alignItems: "flex-start",
  },
  bulletPoint: {
    width: 15,
    fontSize: 9,
    textAlign: "center",
  },
  termText: {
    flex: 1,
    fontSize: 8,
  },
  termLabel: {
    fontWeight: "bold",
  },
  remarksBox: {
    borderWidth: 1,
    borderColor: "#000000",
    padding: 10,
    marginBottom: 25,
  },
  remarkItem: {
    flexDirection: "row",
    marginBottom: 4,
  },
  remarkDash: {
    width: 15,
    textAlign: "center",
  },
  remarkText: {
    flex: 1,
    fontSize: 8,
  },

  // ── Signature block ─────────────────────────────────────────────────────────
  // FIX: was missing borderRightWidth and borderBottomWidth on container.
  signatureContainer: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#000000",
  },
  signatureDataRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  signatureDataCell: {
    width: "50%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    padding: 10,
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  signatureDataCellLast: {
    width: "50%",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    borderRightWidth: 1,
    borderRightColor: "#000000",
    padding: 10,
  },
  sigBoxLeft: {
    width: "50%",
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  sigBoxRight: {
    width: "50%",
  },
  sigHeader: {
    backgroundColor: "#07292A",
    padding: 5,
  },
  sigHeaderText: {
    color: "#ffffff",
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
  },
  sigBodyArea: {
    height: 50,
  }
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
  logoUrl,
}: BrandedQuotationDocumentProps) => {
  const safeItems = items || []
  const subtotal = safeItems.reduce((sum, item) => sum + ((item.qty || 0) * (item.unitPrice || 0)), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  

  const mappedItems = safeItems.map(i => ({
    description: i.name + (i.spec ? ` (${i.spec})` : ""),
    unit: i.unit || "PCS",
    price: i.unitPrice || 0,
    qty: i.qty || 0
  }))

  const qtnNoRaw = quotation?.quotationNumber || quotation?.enquiry?.enquiryNumber || quotation?.id?.substring(0, 8).toUpperCase() || "N/A"
  const qtnNo = qtnNoRaw.split(/ REV/i)[0]
  const dateIssued = quotation?.sentAt ? new Date(quotation?.sentAt).toLocaleDateString("en-GB") : new Date().toLocaleDateString("en-GB")
  const rev = `REV${quotation?.version ? Math.max(0, quotation?.version - 1) : 0}`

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
          <View style={{ width: "48%", paddingTop: 5 }}>
            <Text style={{ fontSize: 14, fontWeight: "bold", marginBottom: 8, color: "#000000" }}>Jedar Steel Factory ®</Text>
            
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
              <Svg width="12" height="12" viewBox="0 0 24 24">
                <Circle cx="12" cy="12" r="12" fill="#17686F" />
                <Path d="M12 6.5c-1.93 0-3.5 1.57-3.5 3.5 0 2.62 3.5 6.5 3.5 6.5s3.5-3.88 3.5-6.5c0-1.93-1.57-3.5-3.5-3.5zm0 4.75c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25z" fill="#ffffff" />
              </Svg>
              <Text style={{ fontSize: 8, color: "#000000", marginLeft: 6 }}>Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates</Text>
            </View>
            
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
              <Svg width="12" height="12" viewBox="0 0 24 24">
                <Circle cx="12" cy="12" r="12" fill="#17686F" />
                <Path d="M17.5 8h-11c-.83 0-1.5.67-1.5 1.5v5c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-5c0-.83-.67-1.5-1.5-1.5zm-5.5 4l-4.5-3h9l-4.5 3z" fill="#ffffff" />
              </Svg>
              <Text style={{ fontSize: 8, color: "#000000", marginLeft: 6 }}>info@jsf.ae</Text>
            </View>
            
            <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
              <Svg width="12" height="12" viewBox="0 0 24 24">
                <Circle cx="12" cy="12" r="12" fill="#17686F" />
                <Path d="M15.5 13.5c-.6 0-1.2-.1-1.7-.3-.2-.1-.4 0-.5.2l-1.1 1.1c-1.6-.8-2.9-2.1-3.7-3.7l1.1-1.1c.1-.1.2-.3.2-.5-.2-.5-.3-1.1-.3-1.7 0-.3-.3-.6-.6-.6h-1.9c-.3 0-.6.3-.6.6 0 5 4 9 9 9 .3 0 .6-.3.6-.6v-1.9c0-.3-.3-.6-.6-.6z" fill="#ffffff" />
              </Svg>
              <Text style={{ fontSize: 8, color: "#000000", marginLeft: 6 }}>+971 56 225 9998</Text>
            </View>
          </View>

          {/* Meta Table Right */}
          <View style={styles.metaTable}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelDark}>Reference N°</Text>
              <Text style={styles.metaValueDark}>{qtnNo}</Text>
              <Text style={styles.metaRevDark}>{rev}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Date of issue</Text>
              <Text style={styles.metaValueWhite}>{dateIssued}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Company Name</Text>
              <Text style={styles.metaValueWhite}>{client?.name || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Client&apos;s Code</Text>
              <Text style={styles.metaValueWhite}>{client?.clientCode || (client?.name ? client.name.substring(0, 3).toUpperCase() : "N/A")}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>Address</Text>
              <Text style={styles.metaValueWhite}>{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabelWhite}>E-mail</Text>
              <Text style={styles.metaValueWhiteLink}>{client?.email || "N/A"}</Text>
            </View>
            <View style={styles.metaRowLast}>
              <Text style={styles.metaLabelWhite}>Phone Number</Text>
              <Text style={styles.metaValueWhite}>{client?.phone || "N/A"}</Text>
            </View>
          </View>
        </View>

        {/* Items Table */}
        <View style={styles.table}>
          {/* Header */}
          <View style={styles.tableHeaderRow}>
            <View style={styles.col1Header}><Text style={styles.tableHeaderCell}>Item N°</Text></View>
            <View style={styles.col2Header}><Text style={styles.tableHeaderCell}>Item Description</Text></View>
            <View style={styles.col3Header}><Text style={styles.tableHeaderCell}>Unit</Text></View>
            <View style={styles.col4Header}><Text style={styles.tableHeaderCell}>Unit Price (AED)</Text></View>
            <View style={styles.col5Header}><Text style={styles.tableHeaderCell}>Quantity</Text></View>
            <View style={styles.col6Header}><Text style={styles.tableHeaderCell}>Amount (AED)</Text></View>
          </View>

          {/* Rows */}
          {mappedItems.map((item, idx) => (
            <View key={idx} style={styles.tableDataRow} wrap={false}>
              <View style={styles.col1}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{idx + 1}</Text></View>
              <View style={styles.col2}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.description}</Text></View>
              <View style={styles.col3}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.unit}</Text></View>
              <View style={styles.col4}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text></View>
              <View style={styles.col5}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text></View>
              <View style={styles.col6}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{(item.price * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text></View>
            </View>
          ))}

          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Subtotal Before Tax</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text></View>
          </View>

          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Tax (VAT 5%)</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text></View>
          </View>

          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total Amount</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</Text></View>
          </View>

          <View style={styles.wordsRow} wrap={false}>
            <View style={[styles.wordsLabelCell, {justifyContent: "center", alignItems: "center"}]}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total in Words</Text></View>
            <View style={[styles.wordsValueCell, {justifyContent: "center"}]}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>{totalInWords}</Text></View>
          </View>
        </View>

        {/* TERMS AND CONDITIONS */}
        <Text style={styles.termsTitle}>TERMS AND CONDITIONS</Text>
        <View style={styles.termsList}>
          {quotation?.paymentTerms ? (
            <View style={styles.termItem}>
              <Text style={styles.bulletPoint}>o</Text>
              <Text style={styles.termText}><Text style={styles.termLabel}>Payment Terms: </Text>{quotation?.paymentTerms}</Text>
            </View>
          ) : null}
          {quotation?.deliveryTerms ? (
            <View style={styles.termItem}>
              <Text style={styles.bulletPoint}>o</Text>
              <Text style={styles.termText}><Text style={styles.termLabel}>Delivery Terms: </Text>{quotation?.deliveryTerms}</Text>
            </View>
          ) : null}
          {quotation?.leadTime ? (
            <View style={styles.termItem}>
              <Text style={styles.bulletPoint}>o</Text>
              <Text style={styles.termText}><Text style={styles.termLabel}>Lead Time: </Text>{quotation?.leadTime}</Text>
            </View>
          ) : null}
          {quotation?.validity ? (
            <View style={styles.termItem}>
              <Text style={styles.bulletPoint}>o</Text>
              <Text style={styles.termText}><Text style={styles.termLabel}>Validity: </Text>{quotation?.validity}</Text>
            </View>
          ) : null}
          {quotation?.remarks ? (
            <View style={styles.termItem}>
              <Text style={styles.bulletPoint}>o</Text>
              <Text style={styles.termText}><Text style={styles.termLabel}>Remarks:</Text></Text>
            </View>
          ) : null}
        </View>

        {/* Remarks Box */}
        {quotation?.remarks ? (
          <View style={styles.remarksBox} wrap={false}>
            {quotation?.remarks.split('\n').map((rmk: string, i: number) => (
              <View style={styles.remarkItem} key={i}>
                <Text style={styles.remarkDash}>-</Text>
                <Text style={styles.remarkText}>{rmk.trim()}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Signatures */}
        <View style={styles.signatureContainer} wrap={false}>
          <View style={styles.sigBoxLeft}>
            <View style={styles.sigHeader}>
              <Text style={styles.sigHeaderText}>Prepared By</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 4, height: 50 }}>
              {quotation?.preparedBySignature ? (
                <Image src={quotation.preparedBySignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
              ) : null}
              {quotation?.preparedBy ? (
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {quotation.preparedBy}</Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(quotation.createdAt)}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <View style={styles.sigBoxRight}>
            <View style={styles.sigHeader}>
              <Text style={styles.sigHeaderText}>Approved By</Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 4, height: 50 }}>
              {quotation?.approvedBySignature ? (
                <Image src={quotation.approvedBySignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
              ) : null}
              {quotation?.approvedBy ? (
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {quotation.approvedBy}</Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(quotation.updatedAt)}</Text>
                </View>
              ) : null}
            </View>
          </View>
        </View>


      </Page>
    </Document>
  )
}
