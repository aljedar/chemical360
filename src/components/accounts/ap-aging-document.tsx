import * as React from "react"
import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer"
import { format } from "date-fns"

Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFqL_OWxPt3bztM.ttf' },
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFqL_OWxPt3bztM.ttf', fontWeight: 'bold' }
  ]
})

const styles = StyleSheet.create({
  page: {
    padding: 35,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 8,
    color: '#334155'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
    borderBottomWidth: 2,
    borderBottomColor: '#17686F',
    paddingBottom: 12
  },
  titleSection: { width: '60%' },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
    textTransform: 'uppercase'
  },
  subtitle: {
    fontSize: 9,
    color: '#17686F',
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  companyInfo: { width: '40%', textAlign: 'right' },
  companyName: { fontSize: 10, fontWeight: 'bold', color: '#0f172a' },
  metaText: { fontSize: 8, color: '#64748b', marginTop: 2 },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    gap: 8
  },
  summaryCard: {
    width: '24%',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 4,
    padding: 8
  },
  cardLabel: { fontSize: 7, color: '#64748b', fontWeight: 'bold', textTransform: 'uppercase' },
  cardValue: { fontSize: 11, fontWeight: 'bold', color: '#0f172a', marginTop: 4 },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1D3534',
    color: '#ffffff',
    paddingVertical: 6,
    paddingHorizontal: 6,
    fontWeight: 'bold'
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 5,
    paddingHorizontal: 6
  },
  colVendor: { width: '30%' },
  colBill: { width: '15%' },
  colDate: { width: '12%' },
  colAmt: { width: '13%', textAlign: 'right' },
  colPaid: { width: '13%', textAlign: 'right' },
  colBal: { width: '17%', textAlign: 'right', fontWeight: 'bold' },
  totalRow: {
    flexDirection: 'row',
    backgroundColor: '#17686F',
    color: '#ffffff',
    paddingVertical: 7,
    paddingHorizontal: 6,
    marginTop: 10,
    borderRadius: 3,
    fontWeight: 'bold'
  },
  footer: {
    position: 'absolute',
    bottom: 25,
    left: 35,
    right: 35,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 8,
    fontSize: 7,
    color: '#94a3b8'
  }
})

interface ApAgingDocumentProps {
  details: any[]
  summary: Record<string, number>
  asOfDate?: Date
  generatedAt: Date
}

export const ApAgingDocument: React.FC<ApAgingDocumentProps> = ({ details, summary, asOfDate, generatedAt }) => {
  const fmt = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>AP Aging Report</Text>
            <Text style={styles.subtitle}>Accounts Payable Summary &amp; Vendor Bill Breakdown</Text>
          </View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>Rockany Construction Chemicals</Text>
            <Text style={styles.metaText}>As of Date: {asOfDate ? format(asOfDate, 'dd/MM/yyyy') : format(generatedAt, 'dd/MM/yyyy')}</Text>
          </View>
        </View>

        {/* Summary Cards */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.cardLabel}>Current (0-30 Days)</Text>
            <Text style={styles.cardValue}>AED {fmt(summary["Current (0-30)"] || 0)}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.cardLabel}>Overdue (31-60 Days)</Text>
            <Text style={styles.cardValue}>AED {fmt(summary["Overdue 31-60"] || 0)}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.cardLabel}>Overdue (61-90 Days)</Text>
            <Text style={styles.cardValue}>AED {fmt(summary["Overdue 61-90"] || 0)}</Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.cardLabel}>Overdue (90+ Days)</Text>
            <Text style={styles.cardValue}>AED {fmt(summary["Overdue 90+"] || 0)}</Text>
          </View>
        </View>

        {/* Table Header */}
        <View style={styles.tableHeader}>
          <Text style={styles.colVendor}>Vendor Name</Text>
          <Text style={styles.colBill}>Bill #</Text>
          <Text style={styles.colDate}>Due Date</Text>
          <Text style={styles.colAmt}>Total Amt</Text>
          <Text style={styles.colPaid}>Paid Amt</Text>
          <Text style={styles.colBal}>Outstanding (AED)</Text>
        </View>

        {/* Table Rows */}
        {details.map((bill, idx) => (
          <View key={idx} style={styles.tableRow}>
            <Text style={styles.colVendor}>{bill.vendorName}</Text>
            <Text style={styles.colBill}>{bill.billNumber}</Text>
            <Text style={styles.colDate}>{bill.dueDate ? format(new Date(bill.dueDate), 'dd/MM/yyyy') : '-'}</Text>
            <Text style={styles.colAmt}>{fmt(bill.amount)}</Text>
            <Text style={styles.colPaid}>{fmt(bill.amountPaid)}</Text>
            <Text style={styles.colBal}>{fmt(bill.balance)}</Text>
          </View>
        ))}

        <View style={styles.totalRow}>
          <Text style={styles.colVendor}>TOTAL PAYABLES OUTSTANDING</Text>
          <Text style={styles.colBill}></Text>
          <Text style={styles.colDate}></Text>
          <Text style={styles.colAmt}></Text>
          <Text style={styles.colPaid}></Text>
          <Text style={styles.colBal}>AED {fmt(summary["Total"] || 0)}</Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>P.O. Box 4462 New Industrial Area, Um Al Quwain, U.A.E. | Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173 | Email: info@rockanyplus.com | Website: www.rockanyplus.com</Text>
          <Text>Generated: {format(generatedAt, 'dd/MM/yyyy HH:mm:ss')}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
