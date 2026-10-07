import * as React from "react"
import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer"
import { format } from "date-fns"
import { VATReturnData } from "@/app/actions/tax"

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
    fontSize: 9,
    color: '#334155'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#17686F',
    paddingBottom: 15
  },
  titleSection: { width: '60%' },
  title: {
    fontSize: 20,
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
  companyName: { fontSize: 11, fontWeight: 'bold', color: '#0f172a' },
  metaText: { fontSize: 8, color: '#64748b', marginTop: 2 },
  sectionHeader: {
    backgroundColor: '#1D3534',
    color: '#ffffff',
    fontSize: 10,
    fontWeight: 'bold',
    padding: 6,
    marginTop: 12,
    borderRadius: 3,
    textTransform: 'uppercase'
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginTop: 4,
    fontWeight: 'bold'
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 5,
    paddingHorizontal: 8
  },
  colDesc: { width: '50%' },
  colNum: { width: '25%', textAlign: 'right' },
  totalRow: {
    flexDirection: 'row',
    backgroundColor: '#17686F',
    color: '#ffffff',
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 15,
    borderRadius: 3,
    fontWeight: 'bold'
  },
  totalText: { color: '#ffffff', fontSize: 10, fontWeight: 'bold' },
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

interface VATReturnDocumentProps {
  data: VATReturnData
  generatedAt: Date
}

export const VATReturnDocument: React.FC<VATReturnDocumentProps> = ({ data, generatedAt }) => {
  const fmt = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const periodStr = `${format(new Date(data.periodStart), 'dd/MM/yyyy')} - ${format(new Date(data.periodEnd), 'dd/MM/yyyy')}`

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>VAT Return Form 201</Text>
            <Text style={styles.subtitle}>Federal Tax Authority (FTA) Format • UAE VAT</Text>
          </View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>Jedar Steel Factory L.L.C</Text>
            <Text style={styles.metaText}>TRN: 100293847500003</Text>
            <Text style={styles.metaText}>Tax Period: {periodStr}</Text>
          </View>
        </View>

        {/* Section 1: Output VAT */}
        <Text style={styles.sectionHeader}>1. Output VAT (Sales &amp; Other Outputs)</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>Description</Text>
          <Text style={styles.colNum}>Amount (AED)</Text>
          <Text style={styles.colNum}>VAT Amount (AED)</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.colDesc}>Standard rated supplies in Dubai / UAE (5%)</Text>
          <Text style={styles.colNum}>{fmt(data.sales.amount)}</Text>
          <Text style={styles.colNum}>{fmt(data.sales.vat)}</Text>
        </View>

        {/* Section 2: Input VAT */}
        <Text style={styles.sectionHeader}>2. Input VAT (Purchases &amp; Other Inputs)</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>Description</Text>
          <Text style={styles.colNum}>Amount (AED)</Text>
          <Text style={styles.colNum}>VAT Amount (AED)</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.colDesc}>Standard rated purchases in UAE (5%)</Text>
          <Text style={styles.colNum}>{fmt(data.purchases.amount)}</Text>
          <Text style={styles.colNum}>{fmt(data.purchases.vat)}</Text>
        </View>

        {/* Section 3: Expenses VAT */}
        <Text style={styles.sectionHeader}>3. Input VAT (Operating Expenses)</Text>
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>Description</Text>
          <Text style={styles.colNum}>Amount (AED)</Text>
          <Text style={styles.colNum}>VAT Amount (AED)</Text>
        </View>
        <View style={styles.tableRow}>
          <Text style={styles.colDesc}>Standard rated expenses in UAE (5%)</Text>
          <Text style={styles.colNum}>{fmt(data.expenses.amount)}</Text>
          <Text style={styles.colNum}>{fmt(data.expenses.vat)}</Text>
        </View>

        {/* Section 4: Net VAT Payable / Refundable */}
        <Text style={styles.sectionHeader}>4. Net VAT Payable / (Refundable)</Text>
        <View style={styles.totalRow}>
          <Text style={[styles.colDesc, styles.totalText]}>Total Net VAT Payable / (Refundable)</Text>
          <Text style={[styles.colNum, styles.totalText]}></Text>
          <Text style={[styles.colNum, styles.totalText]}>AED {fmt(data.netVatDue)}</Text>
        </View>

        <View style={styles.footer} fixed>
          <Text>JSF ERP • Official VAT Return 201 Document</Text>
          <Text>Generated: {format(generatedAt, 'dd/MM/yyyy HH:mm:ss')}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
