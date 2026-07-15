/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatSignatureDate } from "@/lib/utils/format-signature-date";
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"




const styles = StyleSheet.create({
  page: {
    paddingTop: 125,
    paddingBottom: 95,
    paddingHorizontal: 6,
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
  },
  footerImage: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 595,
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
    fontWeight: 700,
    color: "#0f5156",
    letterSpacing: 0.5,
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
    
    alignItems: "stretch",
  },
  metaRowLast: {
    flexDirection: "row",
    
    alignItems: "stretch",
  },
  metaLabelCell: {
    backgroundColor: "#ffffff",
    color: "#000000",
    paddingHorizontal: 6,
    paddingVertical: 5,
    fontWeight: 400,
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  },
  metaLabelDark: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 5,
    fontWeight: 600,
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  },
  metaValueDark: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 5,
    fontWeight: "bold",
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
    flex: 1,
  borderRightWidth: 1, borderRightColor: "#000000"},
  metaRevDark: {
    backgroundColor: "#07292A",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 5,
    fontWeight: 600,
    fontSize: 8,
    justifyContent: "center",
    textAlign: "center",
  borderRightWidth: 1, borderRightColor: "#000000"},
  metaValueCell: {
    paddingHorizontal: 6,
    paddingVertical: 5,
    color: "#000000",
    fontSize: 8,
    fontWeight: 400,
    justifyContent: "center",
    textAlign: "center",
    flex: 1,
  borderRightWidth: 1, borderRightColor: "#000000"},
  revCell: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 5,
    fontWeight: 600,
    fontSize: 7,
    borderLeftWidth: 1,
    borderLeftColor: "#000000",
    justifyContent: "center",
    textAlign: "center",
    width: 45,
  borderRightWidth: 1, borderRightColor: "#000000"},
  table: {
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
  tableHeaderCol: { color: "#ffffff", fontSize: 7.5, fontWeight: 600 },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    
    alignItems: "stretch",
  },
  tableRowEven: {
    backgroundColor: "#fafafa",
  },
  colNo: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colDesc: { width: "40%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colUnit: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colPrice: { width: "15%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colQty: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colAmount: { width: "15%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  
  colNoHeader: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colDescHeader: { width: "40%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colUnitHeader: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colPriceHeader: { width: "15%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colQtyHeader: { width: "10%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },
  colAmountHeader: { width: "15%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 5 },

  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#17686F",
    alignItems: "stretch",
  },
  summaryLabelCell: {
    width: "85%",
    backgroundColor: "#17686F",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: 8,
    textAlign: "center",
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "#000000",
    paddingVertical: 5,
  },
  summaryValueCell: {
    // FIX: was missing borderRightWidth — rightmost edge of value cell was absent
    width: "15%",
    color: "#000000",
    backgroundColor: "#ffffff",
    fontWeight: 700,
    fontSize: 8,
    textAlign: "center",
    paddingVertical: 5,
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  wordsRow: {
    flexDirection: "row",
    alignItems: "stretch",
  },
  wordsLabelCell: {
    width: "30%",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontWeight: 600,
    fontSize: 8,
    textAlign: "center",
    borderRightWidth: 1,
    borderRightColor: "#ffffff",
    // FIX: add bottom+right to close the table bottom edge
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    paddingVertical: 5,
  },
  wordsValueCell: {
    width: "70%",
    backgroundColor: "#07292A",
    color: "#ffffff",
    fontWeight: 700,
    fontSize: 8,
    paddingHorizontal: 6,
    paddingVertical: 5,
    textAlign: "center",
    // FIX: add borders to close the table bottom-right corner
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    borderRightWidth: 1,
    borderRightColor: "#000000",
  },
  beneficiarySection: {
    marginTop: 5,
  },
  beneficiaryTitle: {
    fontSize: 10,
    fontWeight: "normal",
    color: "#000000",
    marginBottom: 6,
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
    color: "#000000",
  },
  paymentTermsBox: {
    borderWidth: 1,
    borderColor: "#000000",
    padding: 6,
    marginTop: 8,
    
  },
  customPaymentTermsBox: {
    borderWidth: 1,
    borderColor: "#000000",
    padding: 6,
    marginTop: 8,
    marginBottom: 8,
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
    paddingVertical: 5,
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

interface InvoiceDocumentProps {
  invoice: any
  type: "TAX" | "PROFORMA"
  headerUrl?: string
  footerUrl?: string
  logoUrl?: string
  sealUrl?: string
}

export const InvoiceDocument = ({ invoice, type, headerUrl, footerUrl, logoUrl, sealUrl }: InvoiceDocumentProps) => {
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

  const words = numberToWords(total)
  const totalInWords = words.endsWith("Only") ? words : `${words} Only`

  const formatNum = (num: number) => num.toLocaleString('en-US', { minimumFractionDigits: 2 }).replace(/,/g, ' ')

  return (
    <Document>
      <Page size="A4" style={[styles.page, { paddingTop: 145, paddingBottom: 125 }]}>
        {/* Absolute Header Overlay */}
        {headerUrl ? <Image src={headerUrl} style={[styles.headerImage, { height: 131 }]} fixed /> : null}

        {/* Absolute Footer Overlay */}
        {footerUrl ? <Image src={footerUrl} style={[styles.footerImage, { height: 112 }]} fixed /> : null}

        {/* Background Watermark Removed per user request */}

        {/* META TABLES CONTAINER */}
        <View style={styles.metaContainer}>
          {/* LEFT TABLE: BILL TO */}
          <View style={styles.metaTableLeft}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Bill to</Text></View>
              <View style={styles.metaValueDark}><Text>{client?.name}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>TRN / SIREN N°</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.trn || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Address</Text></View>
              <View style={styles.metaValueCell}><Text>{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>E-mail</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.email || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Phone Number</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.phone || "N/A"}</Text></View>
            </View>
          </View>

          {/* RIGHT TABLE: DOCUMENT INFO */}
          <View style={styles.metaTableRight}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>{type === "PROFORMA" ? "Proforma Invoice N°" : "Tax Invoice N°"}</Text></View>
              <View style={styles.metaValueDark}><Text>{invoice.invoiceNumber}</Text></View>
              {type === "PROFORMA" && (
                <View style={[styles.metaRevDark, { width: 45, backgroundColor: "#17686F", color: "#ffffff", padding: 4, fontWeight: "bold", fontSize: 8, textAlign: "center", borderLeftWidth: 1, borderLeftColor: "#000000" }]}><Text>REV{invoice.revision || 0}</Text></View>
              )}
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Date of Issue</Text></View>
              <View style={styles.metaValueCell}><Text>{new Date(invoice.issuedAt).toLocaleDateString()}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>LPO N°</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.jobOrder?.clientPurchaseOrder || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>{type === "PROFORMA" ? "Quotation N°" : "Delivery Order N°"}</Text></View>
              <View style={styles.metaValueCell}><Text>{type === "PROFORMA" ? (invoice.quotation?.quotationNumber || "N/A") : (invoice.deliveryOrder?.doNumber || "N/A")}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Due Date</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>{type === "PROFORMA" && invoice.deliveryTerms ? "Delivery Terms" : "Place of Delivery"}</Text></View>
              <View style={styles.metaValueCell}><Text>{(type === "PROFORMA" && invoice.deliveryTerms) ? invoice.deliveryTerms : (client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398")}</Text></View>
            </View>
          </View>
        </View>

        {/* ITEMS TABLE */}
        <View style={styles.table}>
          {/* TABLE HEADER */}
          <View style={styles.tableHeader}>
            <View style={styles.colNoHeader}><Text style={[styles.tableHeaderCol, { textAlign: "center", width: "100%" }]}>Item N°</Text></View>
            <View style={styles.colDescHeader}><Text style={[styles.tableHeaderCol, { textAlign: "left", width: "100%" }]}>Item Description</Text></View>
            <View style={styles.colUnitHeader}><Text style={[styles.tableHeaderCol, { textAlign: "center", width: "100%" }]}>Unit</Text></View>
            <View style={styles.colPriceHeader}><Text style={[styles.tableHeaderCol, { textAlign: "center", width: "100%" }]}>Unit Price (AED)</Text></View>
            <View style={styles.colQtyHeader}><Text style={[styles.tableHeaderCol, { textAlign: "center", width: "100%" }]}>Quantity</Text></View>
            <View style={styles.colAmountHeader}><Text style={[styles.tableHeaderCol, { textAlign: "center", width: "100%" }]}>Amount (AED)</Text></View>
          </View>

          {/* TABLE ROWS */}
          {items.map((item: any, idx: number) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 0 ? {} : styles.tableRowEven]} wrap={false}>
              <View style={styles.colNo}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{idx + 1}</Text></View>
              <View style={styles.colDesc}><Text style={{ textAlign: "left", fontSize: 7.5, color: "#000000" }}>{item.description}</Text></View>
              <View style={styles.colUnit}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{item.unit}</Text></View>
              <View style={styles.colPrice}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{formatNum(item.price)}</Text></View>
              <View style={styles.colQty}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{formatNum(item.qty)}</Text></View>
              <View style={styles.colAmount}><Text style={{ textAlign: "center", fontSize: 7.5, color: "#000000" }}>{formatNum(item.price * item.qty)}</Text></View>
            </View>
          ))}

          {/* TOTALS */}
          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Subtotal Before Tax</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8 }}>{formatNum(subtotal)}</Text></View>
          </View>
          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Tax (VAT 5%)</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8 }}>{formatNum(invoice.vatAmount)}</Text></View>
          </View>
          <View style={styles.summaryRow} wrap={false}>
            <View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8 }}>Total Amount After Tax</Text></View>
            <View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8 }}>{formatNum(total)}</Text></View>
          </View>

          {/* TOTAL IN WORDS */}
          <View style={styles.wordsRow} wrap={false}>
            <View style={[styles.wordsLabelCell, {justifyContent: "center", alignItems: "center"}]}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total in Words</Text></View>
            <View style={[styles.wordsValueCell, {justifyContent: "center"}]}><Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>{totalInWords}</Text></View>
          </View>
        </View>

        {/* PAYMENT TERMS (Custom Installments / Rules) */}
        {invoice.paymentTerms && (
          <View style={styles.customPaymentTermsBox} wrap={false}>
            <Text style={{ fontSize: 7.5, color: "#000000", marginBottom: 3 }}>Payment terms:</Text>
            {invoice.paymentTerms.split('\n').map((line: string, i: number) => (
              <Text key={i} style={{ fontSize: 7.5, color: "#000000", marginBottom: 1 }}>{line}</Text>
            ))}
          </View>
        )}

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
            <Text style={styles.beneficiaryValue}></Text>
          </View>
        </View>

        {/* PAYMENT TERMS BOX */}
        <View style={styles.paymentTermsBox}>
          {(invoice.remarks || "- CDC (100 % payment by cheque on delivery).").split('\n').map((line: string, i: number) => (
            <Text key={i} style={styles.paymentTermsText}>{line}</Text>
          ))}
        </View>

        {/* SIGNATURE CONTAINER */}
        <View style={styles.signatureContainer} wrap={false}>
          <View style={{ flexDirection: "row", width: "100%" }}>
            <View style={[styles.signatureBoxLeft]}>
              <View style={[styles.signatureHeaderCell, { width: "100%", borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Prepared By</Text></View>
              <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 5, height: 50, borderRightWidth: 1, borderRightColor: "#000000" }}>
                {invoice.preparedBySignature ? (
                  <Image src={invoice.preparedBySignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
                ) : null}
                {invoice.preparedBy ? (
                  <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                    <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {invoice.preparedBy}</Text>
                    <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(invoice.issuedAt)}</Text>
                  </View>
                ) : null}
              </View>
            </View>
            <View style={[styles.signatureBoxLeft, { borderLeftWidth: 0 }]}>
              <View style={[styles.signatureHeaderCell, { width: "100%", borderRightWidth: 1, borderRightColor: "#000000" }]}><Text>Authorized Signatory</Text></View>
              <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 6, paddingVertical: 5, height: 50, borderRightWidth: 1, borderRightColor: "#000000" }}>
                {invoice.authorizedBySignature ? (
                  <Image src={invoice.authorizedBySignature} style={{ width: 60, height: 40, objectFit: "contain" }} />
                ) : null}
                {invoice.authorizedByName ? (
                  <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                    <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {invoice.authorizedByName}</Text>
                    <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(invoice.issuedAt)}</Text>
                  </View>
                ) : null}
              </View>
            </View>
            <View style={[styles.signatureBoxRight]}>
              <View style={[styles.signatureHeaderCell, { width: "100%" }]}><Text>Company Stamp</Text></View>
              <View style={{ height: 50 }} />
            </View>
            {/* STAMP OVERLAY */}
            {sealUrl ? (
              <Image 
                src={sealUrl} 
                style={{ 
                  position: "absolute", 
                  bottom: -36, 
                  left: "40%", 
                  width: 72, 
                  height: 72, 
                  marginLeft: -36,
                  opacity: 0.9,
                }} 
              />
            ) : null}
          </View>
        </View>

        {/* BRANDED FOOTER IMAGE */}
        {footerUrl && <Image src={footerUrl} style={styles.footerImage} fixed />}
      </Page>
    </Document>
  )
}
