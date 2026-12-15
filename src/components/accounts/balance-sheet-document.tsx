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
    letterSpacing: 0.5,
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
    marginTop: 10,
    borderRadius: 3,
    textTransform: 'uppercase'
  },
  subSectionHeader: {
    backgroundColor: '#f1f5f9',
    color: '#17686F',
    fontSize: 8,
    fontWeight: 'bold',
    padding: 4,
    paddingLeft: 8,
    marginTop: 4,
    textTransform: 'uppercase'
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 5,
    paddingHorizontal: 8
  },
  subTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e2e8f0',
    paddingVertical: 6,
    paddingHorizontal: 8,
    marginVertical: 2
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#07292A',
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginTop: 12,
    borderRadius: 3
  },
  boldText: { fontWeight: 'bold', color: '#0f172a' },
  whiteBoldText: { fontWeight: 'bold', color: '#ffffff', fontSize: 10 },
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

interface BalanceSheetDocumentProps {
  assets: any[]
  liabilities: any[]
  equity: any[]
  totalAssets: number
  totalLiabilities: number
  totalEquity: number
  asOfDate?: Date
  generatedAt: Date
}

export const BalanceSheetDocument: React.FC<BalanceSheetDocumentProps> = ({
  assets,
  liabilities,
  equity,
  totalAssets,
  totalLiabilities,
  totalEquity,
  asOfDate,
  generatedAt
}) => {
  const fmt = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>Balance Sheet</Text>
            <Text style={styles.subtitle}>Statement of Financial Position</Text>
          </View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>JEDAR STEEL FACTORY L.L.C</Text>
            <Text style={styles.metaText}>TRN: 100609887900003</Text>
            <Text style={styles.metaText}>
              As of Date: {asOfDate ? format(new Date(asOfDate), "dd/MM/yyyy") : format(new Date(), "dd/MM/yyyy")}
            </Text>
          </View>
        </View>

        {/* ASSETS */}
        <Text style={styles.sectionHeader}>1. ASSETS</Text>
        {assets.map(acc => (
          <View key={acc.id} style={styles.tableRow}>
            <Text style={{ width: '70%' }}>{acc.accountNumber} — {acc.name}</Text>
            <Text style={{ width: '30%', textAlign: 'right' }}>{fmt(acc.netBalance)} AED</Text>
          </View>
        ))}
        <View style={styles.subTotalRow}>
          <Text style={styles.boldText}>TOTAL ASSETS</Text>
          <Text style={styles.boldText}>{fmt(totalAssets)} AED</Text>
        </View>

        {/* LIABILITIES */}
        <Text style={styles.sectionHeader}>2. LIABILITIES</Text>
        {liabilities.map(acc => (
          <View key={acc.id} style={styles.tableRow}>
            <Text style={{ width: '70%' }}>{acc.accountNumber} — {acc.name}</Text>
            <Text style={{ width: '30%', textAlign: 'right' }}>{fmt(acc.netBalance)} AED</Text>
          </View>
        ))}
        <View style={styles.subTotalRow}>
          <Text style={styles.boldText}>TOTAL LIABILITIES</Text>
          <Text style={styles.boldText}>{fmt(totalLiabilities)} AED</Text>
        </View>

        {/* EQUITY */}
        <Text style={styles.sectionHeader}>3. EQUITY</Text>
        {equity.map(acc => (
          <View key={acc.id} style={styles.tableRow}>
            <Text style={{ width: '70%' }}>{acc.accountNumber} — {acc.name}</Text>
            <Text style={{ width: '30%', textAlign: 'right' }}>{fmt(acc.netBalance)} AED</Text>
          </View>
        ))}
        <View style={styles.subTotalRow}>
          <Text style={styles.boldText}>TOTAL EQUITY</Text>
          <Text style={styles.boldText}>{fmt(totalEquity)} AED</Text>
        </View>

        {/* GRAND EQUILIBRIUM */}
        <View style={styles.grandTotalRow}>
          <Text style={styles.whiteBoldText}>TOTAL LIABILITIES & EQUITY EQUILIBRIUM</Text>
          <Text style={styles.whiteBoldText}>{fmt(totalLiabilities + totalEquity)} AED</Text>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text>P.O. Box 4462 New Industrial Area, Um Al Quwain, U.A.E. | Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173 | Email: info@rockanyplus.com | Website: www.rockanyplus.com</Text>
          <Text>Generated: {format(generatedAt, "dd/MM/yyyy HH:mm")}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  )
}
