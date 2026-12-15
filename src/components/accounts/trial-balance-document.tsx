import * as React from "react"
import { Document, Page, Text, View, StyleSheet, Font } from "@react-pdf/renderer"
import { format } from "date-fns"
import type { AccountBalance } from "@/app/actions/reports"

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
  titleSection: {
    width: '60%'
  },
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
  companyInfo: {
    width: '40%',
    textAlign: 'right'
  },
  companyName: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#0f172a'
  },
  metaText: {
    fontSize: 8,
    color: '#64748b',
    marginTop: 2
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0'
  },
  summaryBox: {
    alignItems: 'center'
  },
  summaryLabel: {
    fontSize: 7,
    color: '#64748b',
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  summaryValue: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#0f172a',
    marginTop: 2
  },
  table: {
    width: '100%'
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#1D3534',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: 3
  },
  headerText: {
    fontSize: 8,
    color: '#ffffff',
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 6,
    paddingHorizontal: 8
  },
  groupRow: {
    flexDirection: 'row',
    backgroundColor: '#f1f5f9',
    paddingVertical: 5,
    paddingHorizontal: 8,
    marginTop: 6
  },
  groupText: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#17686F',
    textTransform: 'uppercase'
  },
  totalRow: {
    flexDirection: 'row',
    backgroundColor: '#07292A',
    paddingVertical: 8,
    paddingHorizontal: 8,
    marginTop: 10,
    borderRadius: 3
  },
  totalText: {
    fontSize: 9,
    color: '#ffffff',
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  colCode: { width: '18%' },
  colName: { width: '42%' },
  colType: { width: '12%' },
  colAmount: { width: '14%', textAlign: 'right' },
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

interface TrialBalanceDocumentProps {
  balances: AccountBalance[]
  asOfDate?: Date
  totalDebit: number
  totalCredit: number
  isBalanced: boolean
  generatedAt: Date
}

export const TrialBalanceDocument: React.FC<TrialBalanceDocumentProps> = ({
  balances,
  asOfDate,
  totalDebit,
  totalCredit,
  isBalanced,
  generatedAt
}) => {
  const fmt = (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  // Group accounts by type or parent
  const grouped = new Map<string, { groupName: string; accounts: AccountBalance[] }>()
  for (const b of balances) {
    let groupKey = b.type
    let groupName = b.type
    const group = grouped.get(groupKey) ?? { groupName, accounts: [] }
    group.accounts.push(b)
    grouped.set(groupKey, group)
  }

  const sortedGroups = Array.from(grouped.entries()).sort((a, b) => a[1].groupName.localeCompare(b[1].groupName))

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>Trial Balance Report</Text>
            <Text style={styles.subtitle}>General Ledger Financial Foundation</Text>
          </View>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>JEDAR STEEL FACTORY L.L.C</Text>
            <Text style={styles.metaText}>TRN: 100609887900003</Text>
            <Text style={styles.metaText}>
              As of Date: {asOfDate ? format(new Date(asOfDate), "dd/MM/yyyy") : format(new Date(), "dd/MM/yyyy")}
            </Text>
          </View>
        </View>

        {/* Executive Summary */}
        <View style={styles.summaryGrid}>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Total Debits (AED)</Text>
            <Text style={styles.summaryValue}>{fmt(totalDebit)}</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Total Credits (AED)</Text>
            <Text style={styles.summaryValue}>{fmt(totalCredit)}</Text>
          </View>
          <View style={styles.summaryBox}>
            <Text style={styles.summaryLabel}>Equilibrium Status</Text>
            <Text style={[styles.summaryValue, { color: isBalanced ? '#059669' : '#dc2626' }]}>
              {isBalanced ? 'BALANCED (100%)' : 'OUT OF BALANCE'}
            </Text>
          </View>
        </View>

        {/* Table Header */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.colCode]}>Account #</Text>
            <Text style={[styles.headerText, styles.colName]}>Account Name</Text>
            <Text style={[styles.headerText, styles.colType]}>Type</Text>
            <Text style={[styles.headerText, styles.colAmount]}>Debit (AED)</Text>
            <Text style={[styles.headerText, styles.colAmount]}>Credit (AED)</Text>
          </View>

          {sortedGroups.map(([groupKey, group]) => (
            <React.Fragment key={groupKey}>
              <View style={styles.groupRow}>
                <Text style={styles.groupText}>{group.groupName} ({group.accounts.length} Accounts)</Text>
              </View>
              {group.accounts.map(acc => {
                let debitVal = 0
                let creditVal = 0
                if (["ASSET", "EXPENSE"].includes(acc.type)) {
                  if (acc.netBalance > 0) debitVal = acc.netBalance
                  else creditVal = Math.abs(acc.netBalance)
                } else {
                  if (acc.netBalance > 0) creditVal = acc.netBalance
                  else debitVal = Math.abs(acc.netBalance)
                }

                return (
                  <View key={acc.id} style={styles.tableRow}>
                    <Text style={styles.colCode}>{acc.accountNumber}</Text>
                    <Text style={styles.colName}>{acc.name}</Text>
                    <Text style={styles.colType}>{acc.type}</Text>
                    <Text style={styles.colAmount}>{debitVal > 0 ? fmt(debitVal) : '—'}</Text>
                    <Text style={styles.colAmount}>{creditVal > 0 ? fmt(creditVal) : '—'}</Text>
                  </View>
                )
              })}
            </React.Fragment>
          ))}

          {/* Grand Totals */}
          <View style={styles.totalRow}>
            <Text style={[styles.totalText, { width: '70%' }]}>TOTAL GENERAL LEDGER EQUILIBRIUM</Text>
            <Text style={[styles.totalText, styles.colAmount]}>{fmt(totalDebit)}</Text>
            <Text style={[styles.totalText, styles.colAmount]}>{fmt(totalCredit)}</Text>
          </View>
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
