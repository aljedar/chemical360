/* eslint-disable @typescript-eslint/no-explicit-any */
import { formatSignatureDate } from "@/lib/utils/format-signature-date";
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
import { numberToWords } from "@/lib/utils/number-to-words"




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
    fontWeight: "bold",
    color: "#0f5156",
    letterSpacing: 0.5,
  },
  metaContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  metaTableLeftWrapper: {
    width: "48%",
    borderWidth: 1.5,
    borderColor: "#000000",
    padding: 1.5,
  },
  metaTableLeftInner: {
    borderWidth: 1.5,
    borderColor: "#000000",
  },
  metaTableRightWrapper: {
    width: "48%",
    borderWidth: 1.5,
    borderColor: "#000000",
    padding: 1.5,
  },
  metaTableRightInner: {
    borderWidth: 1.5,
    borderColor: "#000000",
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    minHeight: 20,
  },
  metaRowLast: {
    flexDirection: "row",
    minHeight: 20,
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
  revCell: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "bold",
    fontSize: 7,
    borderLeftWidth: 1,
    borderLeftColor: "#000000",
    justifyContent: "center",
    textAlign: "center",
    width: 45,
  },
  tableWrapper: {
    borderWidth: 1.5,
    borderColor: "#000000",
    padding: 1.5,
    marginBottom: 15,
  },
  tableInner: {
    borderWidth: 1.5,
    borderColor: "#000000",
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
    fontWeight: "normal",
    textTransform: "uppercase",
    paddingHorizontal: 4,
    paddingVertical: 6,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    minHeight: 22,
    alignItems: "stretch",
  },
  tableRowEven: {
    backgroundColor: "#fafafa",
  },
  colNo: { width: "8%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000", paddingVertical: 6 },
  colDesc: { width: "42%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, paddingVertical: 6 },
  colUnit: { width: "10%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000", paddingVertical: 6 },
  colPrice: { width: "13%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000", paddingVertical: 6 },
  colQty: { width: "12%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000", paddingVertical: 6 },
  colAmount: { width: "15%", textAlign: "center", paddingVertical: 6 },
  
  colNoHeader: { width: "8%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000" },
  colDescHeader: { width: "42%", borderRightWidth: 1, borderRightColor: "#000000", paddingHorizontal: 6, textAlign: "center" },
  colUnitHeader: { width: "10%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000" },
  colPriceHeader: { width: "13%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000" },
  colQtyHeader: { width: "12%", textAlign: "center", borderRightWidth: 1, borderRightColor: "#000000" },
  colAmountHeader: { width: "15%", textAlign: "center" },

  summaryRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#000000",
    backgroundColor: "#17686F",
    minHeight: 20,
    alignItems: "stretch",
  },
  summaryLabelCell: {
    width: "85%",
    color: "#17686F",
    fontWeight: "normal",
    fontSize: 8,
    textAlign: "center",
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "#000000",
    paddingVertical: 4,
  },
  summaryValueCell: {
    width: "15%",
    color: "#000000",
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
    borderRightColor: "#000000",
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
    fontSize: 10,
    fontWeight: "normal",
    color: "#000000",
    textTransform: "uppercase",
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
    minHeight: 45,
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
  signatureContainerWrapper: {
    borderWidth: 1.5,
    borderColor: "#000000",
    padding: 1.5,
    marginTop: 15,
  },
  signatureContainerInner: {
    flexDirection: "row",
    borderWidth: 1.5,
    borderColor: "#000000",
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
          <View style={styles.metaTableLeftWrapper}>
          <View style={styles.metaTableLeftInner}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 75, borderRightWidth: 1.5, borderRightColor: "#ffffff", backgroundColor: "#17686F" }]}><Text>Bill to</Text></View>
              <View style={[styles.metaValueDark, { backgroundColor: "#17686F" }]}><Text>{client?.name}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>TRN N°</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.trn || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>Address</Text></View>
              <View style={styles.metaValueCell}><Text>{[client?.address, client?.country].filter(Boolean).join(", ") || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>E-mail</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.email || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>Phone Number</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.phone || "N/A"}</Text></View>
            </View>
          </View>
          </View>

          {/* RIGHT TABLE: DOCUMENT INFO */}
          <View style={styles.metaTableRightWrapper}>
          <View style={styles.metaTableRightInner}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelDark, { width: 90, borderRightWidth: 1.5, borderRightColor: "#ffffff", backgroundColor: "#17686F" }]}><Text>{type === "PROFORMA" ? "Proforma Invoice N°" : "Tax Invoice N°"}</Text></View>
              <View style={[styles.metaValueDark, { backgroundColor: "#ffffff", color: "#000000" }]}><Text>{invoice.invoiceNumber}</Text></View>
              <View style={[styles.metaRevDark, { width: 45, backgroundColor: "#17686F", color: "#ffffff", padding: 4, fontWeight: "bold", fontSize: 8, textAlign: "center", borderLeftWidth: 1.5, borderLeftColor: "#ffffff" }]}><Text>REV{invoice.revision || 0}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>Date of Issue</Text></View>
              <View style={styles.metaValueCell}><Text>{new Date(invoice.issuedAt).toLocaleDateString()}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>LPO N°</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.jobOrder?.clientPurchaseOrder || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>{type === "PROFORMA" ? "Quotation N°" : "Delivery Order N°"}</Text></View>
              <View style={styles.metaValueCell}><Text>{type === "PROFORMA" ? (invoice.quotation?.quotationNumber || "N/A") : (invoice.deliveryOrder?.doNumber || "N/A")}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>Due Date</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1.5, borderRightColor: "#000000" }]}><Text>{type === "PROFORMA" && invoice.deliveryTerms ? "Delivery Terms" : "Place of Delivery"}</Text></View>
              <View style={styles.metaValueCell}><Text>{(type === "PROFORMA" && invoice.deliveryTerms) ? invoice.deliveryTerms : (client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398")}</Text></View>
            </View>
          </View>
          </View>
        </View>

        {/* ITEMS TABLE */}
        <View style={styles.tableWrapper}>
        <View style={styles.tableInner}>
          {/* TABLE HEADER */}
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderCol, styles.colNoHeader, { borderRightWidth: 1.5 }]}>Item N°</Text>
            <Text style={[styles.tableHeaderCol, styles.colDescHeader, { borderRightWidth: 1.5 }]}>Item Description</Text>
            <Text style={[styles.tableHeaderCol, styles.colUnitHeader, { borderRightWidth: 1.5 }]}>Unit</Text>
            <Text style={[styles.tableHeaderCol, styles.colPriceHeader, { borderRightWidth: 1.5 }]}>Unit Price (AED)</Text>
            <Text style={[styles.tableHeaderCol, styles.colQtyHeader, { borderRightWidth: 1.5 }]}>Quantity</Text>
            <Text style={[styles.tableHeaderCol, styles.colAmountHeader]}>Amount (AED)</Text>
          </View>

          {/* TABLE ROWS */}
          {items.map((item: any, idx: number) => (
            <View key={idx} style={[styles.tableRow, idx % 2 === 0 ? {} : styles.tableRowEven, { borderBottomWidth: 1.5 }]} wrap={false}>
              <View style={[styles.colNo, { borderRightWidth: 1.5 }]}><Text>{idx + 1}</Text></View>
              <View style={[styles.colDesc, { borderRightWidth: 1.5 }]}><Text>{item.description}</Text></View>
              <View style={[styles.colUnit, { borderRightWidth: 1.5 }]}><Text>{item.unit}</Text></View>
              <View style={[styles.colPrice, { borderRightWidth: 1.5 }]}><Text>{formatNum(item.price)} AED</Text></View>
              <View style={[styles.colQty, { borderRightWidth: 1.5 }]}><Text>{formatNum(item.qty)}</Text></View>
              <View style={styles.colAmount}><Text>{formatNum(item.price * item.qty)} AED</Text></View>
            </View>
          ))}
          
          {/* Fill Empty Rows to Push Footer Down if Needed */}
          {items.length < 5 && Array.from({ length: 5 - items.length }).map((_, i) => (
            <View key={`empty-${i}`} style={[styles.tableRow, { borderBottomWidth: 1.5, minHeight: 25 }]} wrap={false}>
              <View style={[styles.colNo, { borderRightWidth: 1.5 }]} />
              <View style={[styles.colDesc, { borderRightWidth: 1.5 }]} />
              <View style={[styles.colUnit, { borderRightWidth: 1.5 }]} />
              <View style={[styles.colPrice, { borderRightWidth: 1.5 }]} />
              <View style={[styles.colQty, { borderRightWidth: 1.5 }]} />
              <View style={styles.colAmount} />
            </View>
          ))}

          {/* SUB-TOTAL */}
          <View style={[styles.summaryRow, { borderBottomWidth: 1.5 }]} wrap={false}>
            <View style={[styles.summaryLabelCell, { borderRightWidth: 1.5 }]}><Text>Subtotal Before Tax</Text></View>
            <View style={styles.summaryValueCell}><Text>{formatNum(subtotal)} AED</Text></View>
          </View>
          {/* VAT */}
          <View style={[styles.summaryRow, { borderBottomWidth: 1.5 }]} wrap={false}>
            <View style={[styles.summaryLabelCell, { borderRightWidth: 1.5 }]}><Text>Tax (VAT 5%)</Text></View>
            <View style={styles.summaryValueCell}><Text>{formatNum(invoice.vatAmount)} AED</Text></View>
          </View>
          {/* TOTAL */}
          <View style={[styles.summaryRow, { borderBottomWidth: 1.5 }]} wrap={false}>
            <View style={[styles.summaryLabelCell, { borderRightWidth: 1.5 }]}><Text>Total Amount After Tax</Text></View>
            <View style={styles.summaryValueCell}><Text>{formatNum(total)} AED</Text></View>
          </View>
          {/* WORDS */}
          <View style={styles.wordsRow} wrap={false}>
            <View style={[styles.wordsLabelCell, { borderRightWidth: 1.5 }]}><Text>Total in Words</Text></View>
            <View style={styles.wordsValueCell}><Text style={{ fontStyle: "italic", textTransform: "uppercase" }}>{totalInWords}</Text></View>
          </View>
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
        <View style={styles.signatureContainerWrapper} wrap={false}>
        <View style={styles.signatureContainerInner}>
          <View style={{ flexDirection: "row", width: "100%" }}>
            <View style={[styles.signatureBoxLeft, { borderRightWidth: 1.5 }]}>
              <View style={[styles.signatureHeaderCell, { width: "100%", borderRightWidth: 1.5, borderRightColor: "#000000", borderBottomWidth: 1.5, borderBottomColor: "#000000" }]}><Text>Beneficiary Signature</Text></View>
              <View style={{ height: 60 }} />
            </View>
            <View style={[styles.signatureBoxRight]}>
              <View style={[styles.signatureHeaderCell, { width: "100%", borderBottomWidth: 1.5, borderBottomColor: "#000000" }]}><Text>Client's Signature</Text></View>
              <View style={{ height: 60 }} />
            </View>
            {/* STAMP OVERLAY */}
            {sealUrl ? (
              <Image 
                src={sealUrl} 
                style={{ 
                  position: "absolute", 
                  top: "30%", 
                  left: "25%", 
                  transform: "translateX(-50%)", 
                  width: 90, 
                  height: 90, 
                  opacity: 0.9 
                }} 
              />
            ) : null}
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
