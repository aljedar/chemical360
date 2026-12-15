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
    marginTop: 14,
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

interface ProfitAndLossDocumentProps {
  revenues: any[]
  cogs: any[]
  expenses: any[]
  totalRevenue: number
  totalCogs: number
  grossProfit: number
  totalExpenses: number
  netProfit: number
  startDate?: Date
  endDate?: Date
  generatedAt: Date
}

export const ProfitAndLossDocument: React.FC<ProfitAndLossDocumentProps> = ({
  revenues,
  cogs,
  expenses,
  totalRevenue,
  totalCogs,
  grossProfit,
  totalExpenses,
  netProfit,
  startDate,
  endDate,
  generatedAt
}) => {
  const fmt = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>Profit & Loss Statement</Text>
            <Text style={styles.subtitle}>Income & Expense Performance Summary</Text>
          </View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>JEDAR STEEL FACTORY L.L.C</Text>
            <Text style={styles.metaText}>TRN: 100609887900003</Text>
            <Text style={styles.metaText}>
              Period: {startDate ? format(new Date(startDate), "dd/MM/yyyy") : "Start"} to {endDate ? format(new Date(endDate), "dd/MM/yyyy") : "End"}
            </Text>
          </View>
        </View>

        {/* REVENUE */}
        <Text style={styles.sectionHeader}>1. OPERATING REVENUE</Text>
        {revenues.map(acc => (
          <View key={acc.id} style={styles.tableRow}>
            <Text style={{ width: '70%' }}>{acc.accountNumber} — {acc.name}</Text>
            <Text style={{ width: '30%', textAlign: 'right' }}>{fmt(acc.netBalance)} AED</Text>
          </View>
        ))}
        <View style={styles.subTotalRow}>
          <Text style={styles.boldText}>TOTAL REVENUE</Text>
          <Text style={styles.boldText}>{fmt(totalRevenue)} AED</Text>
        </View>

        {/* COGS */}
        <Text style={styles.sectionHeader}>2. COST OF GOODS SOLD (COGS)</Text>
        {cogs.map(acc => (
          <View key={acc.id} style={styles.tableRow}>
            <Text style={{ width: '70%' }}>{acc.accountNumber} — {acc.name}</Text>
            <Text style={{ width: '30%', textAlign: 'right' }}>{fmt(acc.netBalance)} AED</Text>
          </View>
        ))}
        <View style={styles.subTotalRow}>
          <Text style={styles.boldText}>TOTAL COST OF GOODS SOLD</Text>
          <Text style={styles.boldText}>{fmt(totalCogs)} AED</Text>
        </View>

        {/* GROSS PROFIT */}
        <View style={[styles.subTotalRow, { backgroundColor: '#e2e8f0' }]}>
          <Text style={styles.boldText}>GROSS PROFIT (REVENUE - COGS)</Text>
          <Text style={styles.boldText}>{fmt(grossProfit)} AED</Text>
        </View>

        {/* OPERATING EXPENSES */}
        <Text style={styles.sectionHeader}>3. OPERATING EXPENSES</Text>
        {expenses.map(acc => (
          <View key={acc.id} style={styles.tableRow}>
            <Text style={{ width: '70%' }}>{acc.accountNumber} — {acc.name}</Text>
            <Text style={{ width: '30%', textAlign: 'right' }}>{fmt(acc.netBalance)} AED</Text>
          </View>
        ))}
        <View style={styles.subTotalRow}>
          <Text style={styles.boldText}>TOTAL OPERATING EXPENSES</Text>
          <Text style={styles.boldText}>{fmt(totalExpenses)} AED</Text>
        </View>

        {/* NET PROFIT / LOSS */}
        <View style={styles.grandTotalRow}>
          <Text style={styles.whiteBoldText}>
            NET {netProfit >= 0 ? 'PROFIT' : 'LOSS'} FOR THE PERIOD
          </Text>
          <Text style={styles.whiteBoldText}>{fmt(netProfit)} AED</Text>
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
