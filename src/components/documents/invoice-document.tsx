/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer"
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
  metaTableLeft: {
    width: "48%",
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  metaTableRight: {
    width: "48%",
    borderWidth: 1,
    borderColor: "#1e293b",
  },
  metaRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#1e293b",
    minHeight: 20,
  },
  metaRowLast: {
    flexDirection: "row",
    minHeight: 20,
  },
  metaLabelCell: {
    backgroundColor: "#17686F",
    color: "#ffffff",
    paddingHorizontal: 6,
    paddingVertical: 4,
    fontWeight: "bold",
    fontSize: 7,
    textTransform: "uppercase",
    justifyContent: "center",
  },
  metaValueCell: {
    paddingHorizontal: 6,
    paddingVertical: 4,
    color: "#1e293b",
    fontSize: 7.5,
    fontWeight: "bold",
    justifyContent: "center",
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
    borderLeftColor: "#1e293b",
    justifyContent: "center",
    textAlign: "center",
    width: 45,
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

interface InvoiceDocumentProps {
  invoice: any
  type: "TAX" | "PROFORMA"
  headerUrl?: string
  footerUrl?: string
  logoUrl?: string
}

export const InvoiceDocument = ({ invoice, type, headerUrl, footerUrl, logoUrl }: InvoiceDocumentProps) => {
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
      <Page size="A4" style={[styles.page, { paddingTop: type === "TAX" ? 145 : 125, paddingBottom: type === "TAX" ? 125 : 95 }]}>
        {/* Absolute Header Overlay */}
        {headerUrl ? <Image src={headerUrl} style={[styles.headerImage, { height: type === "TAX" ? 131 : 107 }]} fixed /> : null}

        {/* Absolute Footer Overlay */}
        {footerUrl ? <Image src={footerUrl} style={[styles.footerImage, { height: type === "TAX" ? 112 : 82 }]} fixed /> : null}

        {/* Background Watermark Removed per user request */}

        {/* META TABLES CONTAINER */}
        <View style={styles.metaContainer}>
          {/* LEFT TABLE: BILL TO */}
          <View style={styles.metaTableLeft}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Bill to</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.name}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>TRN / SIREN N°</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.trn || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Address</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.address || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>E-mail</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.email || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 75, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Phone Number</Text></View>
              <View style={styles.metaValueCell}><Text>{client?.phone || "N/A"}</Text></View>
            </View>
          </View>

          {/* RIGHT TABLE: DOCUMENT INFO */}
          <View style={styles.metaTableRight}>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>{type === "PROFORMA" ? "Proforma Invoice N°" : "Tax Invoice N°"}</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.invoiceNumber}</Text></View>
              {type === "PROFORMA" && (
                <View style={styles.revCell}><Text>REV{invoice.revision || 0}</Text></View>
              )}
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Date of Issue</Text></View>
              <View style={styles.metaValueCell}><Text>{new Date(invoice.issuedAt).toLocaleDateString()}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>LPO N°</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.jobOrder?.clientPurchaseOrder || "N/A"}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>{type === "PROFORMA" ? "Quotation N°" : "Delivery Order N°"}</Text></View>
              <View style={styles.metaValueCell}><Text>{type === "PROFORMA" ? (invoice.quotation?.quotationNumber || "N/A") : (invoice.deliveryOrder?.doNumber || "N/A")}</Text></View>
            </View>
            <View style={styles.metaRow}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Due Date</Text></View>
              <View style={styles.metaValueCell}><Text>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString() : "-"}</Text></View>
            </View>
            <View style={styles.metaRowLast}>
              <View style={[styles.metaLabelCell, { width: 90, borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>{type === "PROFORMA" && invoice.deliveryTerms ? "Delivery Terms" : "Place of Delivery"}</Text></View>
              <View style={styles.metaValueCell}><Text>{(type === "PROFORMA" && invoice.deliveryTerms) ? invoice.deliveryTerms : (client?.address || "Umm Dera - Emirate of Umm Al Quwain, PO BOX: 4398")}</Text></View>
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
            <Text style={styles.summaryValueCell}>{formatNum(invoice.vatAmount)}</Text>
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

        {/* PAYMENT TERMS (Custom Installments / Rules) */}
        {invoice.paymentTerms && (
          <View style={styles.customPaymentTermsBox} wrap={false}>
            <Text style={{ fontSize: 7.5, color: "#1e293b", marginBottom: 3 }}>Payment terms:</Text>
            {invoice.paymentTerms.split('\n').map((line: string, i: number) => (
              <Text key={i} style={{ fontSize: 7.5, color: "#1e293b", marginBottom: 1 }}>{line}</Text>
            ))}
          </View>
        )}

        {/* BENEFICIARY DETAILS */}
        <View style={styles.beneficiarySection} wrap={false}>
          <Text style={styles.beneficiaryTitle}>Beneficiary Details</Text>
          <View style={styles.beneficiaryItem}>
            <Text style={styles.beneficiaryBullet}>o</Text>
            <Text style={styles.beneficiaryLabel}>Beneficiary Name:</Text>
            <Text style={styles.beneficiaryValue}>Jedar Steel Factory LLC</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={styles.beneficiaryBullet}>o</Text>
            <Text style={styles.beneficiaryLabel}>Bank Name:</Text>
            <Text style={styles.beneficiaryValue}>The National Bank of Ras Al Khaimah (P.S.C.)</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={styles.beneficiaryBullet}>o</Text>
            <Text style={styles.beneficiaryLabel}>Account N°:</Text>
            <Text style={styles.beneficiaryValue}>0573646683001</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={styles.beneficiaryBullet}>o</Text>
            <Text style={styles.beneficiaryLabel}>Swift Code:</Text>
            <Text style={styles.beneficiaryValue}>NRAKAEAK</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={styles.beneficiaryBullet}>o</Text>
            <Text style={styles.beneficiaryLabel}>IBAN N°:</Text>
            <Text style={styles.beneficiaryValue}>AE82 0400 0005 7364 6683 001</Text>
          </View>
          <View style={styles.beneficiaryItem}>
            <Text style={styles.beneficiaryBullet}>o</Text>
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
              <View style={[styles.signatureHeaderCell, { width: "100%", borderRightWidth: 1, borderRightColor: "#1e293b" }]}><Text>Beneficiary Signature</Text></View>
              <View style={{ height: 50 }} />
            </View>
            <View style={[styles.signatureBoxRight]}>
              <View style={[styles.signatureHeaderCell, { width: "100%" }]}><Text>Client's Signature</Text></View>
              <View style={{ height: 50 }} />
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
