import * as React from "react"
import { Document, Page, Text, View, StyleSheet, Font, Image } from "@react-pdf/renderer"
import { format } from "date-fns"
import type { LedgerDrillDownResult, ConsolidatedLedgerResult } from "@/app/actions/reports"

Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFqL_OWxPt3bztM.ttf' },
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFqL_OWxPt3bztM.ttf', fontWeight: 'bold' }
  ]
})

const styles = StyleSheet.create({
  page: {
    padding: 30,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 8,
    color: '#334155'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomColor: '#17686F',
    paddingBottom: 12
  },
  titleSection: {
    width: '60%',
    textAlign: 'left',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 4,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  accountSubtitle: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#17686F',
    marginBottom: 8,
  },
  reportInfo: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 16,
  },
  infoGroup: {
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 6.5,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 1,
  },
  infoValue: {
    fontSize: 8,
    color: '#334155',
    fontWeight: 'bold',
  },
  logoSection: {
    width: '40%',
    alignItems: 'flex-end',
    textAlign: 'right',
  },
  logo: {
    width: 100,
    marginBottom: 6,
  },
  companyInfo: {
    color: '#64748b',
    fontSize: 7.5,
    lineHeight: 1.3,
    textAlign: 'right',
  },
  kpiStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    padding: 8,
    marginBottom: 14,
  },
  kpiItem: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 4,
    borderRightWidth: 1,
    borderRightColor: '#e2e8f0',
  },
  kpiItemLast: {
    borderRightWidth: 0,
  },
  kpiLabel: {
    fontSize: 6.5,
    color: '#64748b',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  kpiValue: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  table: {
    width: '100%',
    marginBottom: 16,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#17686F',
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderRadius: 3,
    marginBottom: 3,
  },
  headerText: {
    fontSize: 7,
    color: '#ffffff',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 4.5,
    paddingHorizontal: 6,
  },
  openingRow: {
    flexDirection: 'row',
    backgroundColor: '#f8fafc',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingVertical: 5,
    paddingHorizontal: 6,
  },
  closingRow: {
    flexDirection: 'row',
    backgroundColor: '#0f172a',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: 3,
    marginTop: 4,
  },
  colDate: { width: '11%' },
  colRef: { width: '15%' },
  colNarration: { width: '30%' },
  colSource: { width: '12%' },
  colDebit: { width: '11%', textAlign: 'right' },
  colCredit: { width: '10%', textAlign: 'right' },
  colBalance: { width: '11%', textAlign: 'right' },

  valText: {
    fontSize: 7.5,
    color: '#334155',
  },
  valBold: {
    fontSize: 7.5,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  valEmpty: {
    color: '#cbd5e1',
  },
  badgeText: {
    fontSize: 6.5,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    color: '#17686F',
  },
  closingText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 8,
  },

  // Reconciliation Sign-off section
  signoffContainer: {
    marginTop: 20,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    paddingTop: 12,
  },
  signoffTitle: {
    fontSize: 8,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    color: '#17686F',
    letterSpacing: 0.5,
    marginBottom: 14,
    textAlign: 'center',
  },
  signoffGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
  },
  signoffBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 4,
    padding: 8,
    backgroundColor: '#fafafa',
  },
  signoffRole: {
    fontSize: 7.5,
    fontWeight: 'bold',
    color: '#1e293b',
    textTransform: 'uppercase',
    marginBottom: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 3,
  },
  signoffLine: {
    borderBottomWidth: 1,
    borderBottomColor: '#94a3b8',
    marginBottom: 4,
  },
  signoffMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  signoffLabel: {
    fontSize: 6.5,
    color: '#64748b',
  },

  footer: {
    position: 'absolute',
    bottom: 18,
    left: 30,
    right: 30,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 0.5,
    borderTopColor: '#e2e8f0',
    paddingTop: 4,
  },
  footerText: {
    fontSize: 6.5,
    color: '#94a3b8',
  },
})

interface AccountLedgerDocumentProps {
  data: LedgerDrillDownResult
  startDate?: Date
  endDate?: Date
  fyLabel?: string
  generatedAt: Date
}

function fmt(n: number) {
  return Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export function AccountLedgerDocument({ data, startDate, endDate, fyLabel, generatedAt }: AccountLedgerDocumentProps) {
  const isDebitNormal = ["ASSET", "EXPENSE"].includes(data.accountType)
  const openingDrCr = data.openingBalance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")
  const closingDrCr = data.closingBalance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")
  const netMovement = data.totalDebit - data.totalCredit

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>ACCOUNT LEDGER REPORT</Text>
            <Text style={styles.accountSubtitle}>
              {data.accountCode} — {data.accountName} ({data.accountType})
            </Text>
            <View style={styles.reportInfo}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Financial Year / Period</Text>
                <Text style={styles.infoValue}>
                  {fyLabel ? `${fyLabel} · ` : ""}
                  {startDate ? format(startDate, "dd/MM/yyyy") : "Start"}
                  {" to "}
                  {endDate ? format(endDate, "dd/MM/yyyy") : "Present"}
                </Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Generated Date</Text>
                <Text style={styles.infoValue}>{format(generatedAt, "dd/MM/yyyy HH:mm")}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Total Transactions</Text>
                <Text style={styles.infoValue}>{data.lines.length} posted entries</Text>
              </View>
            </View>
          </View>

          <View style={styles.logoSection}>
            <Image src="https://utfs.io/f/b81177ad-61a8-444d-b6bd-b7bb5ff4f707-1k.png" style={styles.logo} />
            <Text style={[styles.companyInfo, { fontWeight: 'bold', color: '#1e293b' }]}>RCC (Rockany Construction Chemicals)</Text>
            <Text style={styles.companyInfo}>Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Website: www.rockanyplus.com</Text>
            <Text style={styles.companyInfo}>P.O. Box 4462, New Industrial Area, Um Al Quwain, U.A.E.</Text>
            <Text style={styles.companyInfo}>TRN: 104849910500001</Text>
          </View>
        </View>

        {/* KPI Equilibrium Strip */}
        <View style={styles.kpiStrip}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Opening Balance</Text>
            <Text style={[styles.kpiValue, { color: data.openingBalance < 0 ? '#e11d48' : '#1e293b' }]}>
              {fmt(data.openingBalance)} {openingDrCr}
            </Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Period Debits</Text>
            <Text style={[styles.kpiValue, { color: '#059669' }]}>
              AED {fmt(data.totalDebit)}
            </Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Period Credits</Text>
            <Text style={[styles.kpiValue, { color: '#e11d48' }]}>
              AED {fmt(data.totalCredit)}
            </Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Net Movement</Text>
            <Text style={[styles.kpiValue, { color: '#17686F' }]}>
              AED {fmt(netMovement)}
            </Text>
          </View>
          <View style={[styles.kpiItem, styles.kpiItemLast]}>
            <Text style={styles.kpiLabel}>Closing Balance</Text>
            <Text style={[styles.kpiValue, { color: data.closingBalance < 0 ? '#e11d48' : '#17686F' }]}>
              {fmt(data.closingBalance)} {closingDrCr}
            </Text>
          </View>
        </View>

        {/* Transaction Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.colDate]}>Date</Text>
            <Text style={[styles.headerText, styles.colRef]}>Voucher / Ref #</Text>
            <Text style={[styles.headerText, styles.colNarration]}>Narration / Description</Text>
            <Text style={[styles.headerText, styles.colSource]}>Source Type</Text>
            <Text style={[styles.headerText, styles.colDebit]}>Debit (AED)</Text>
            <Text style={[styles.headerText, styles.colCredit]}>Credit (AED)</Text>
            <Text style={[styles.headerText, styles.colBalance]}>Balance (AED)</Text>
          </View>

          {/* Opening Balance Row */}
          <View style={styles.openingRow}>
            <Text style={[styles.valBold, styles.colDate]}>
              {startDate ? format(startDate, "dd/MM/yyyy") : "—"}
            </Text>
            <Text style={[styles.valBold, styles.colRef]}>OPENING</Text>
            <Text style={[styles.valBold, styles.colNarration, { fontStyle: 'italic' }]}>
              Balance Brought Forward (B/F)
            </Text>
            <Text style={[styles.valText, styles.colSource]}>—</Text>
            <Text style={[styles.valText, styles.colDebit]}>—</Text>
            <Text style={[styles.valText, styles.colCredit]}>—</Text>
            <Text style={[styles.valBold, styles.colBalance, { color: data.openingBalance < 0 ? '#e11d48' : '#0f172a' }]}>
              {fmt(data.openingBalance)} {openingDrCr}
            </Text>
          </View>

          {/* Transaction Lines */}
          {data.lines.length === 0 ? (
            <View style={[styles.tableRow, { justifyContent: 'center', paddingVertical: 14 }]}>
              <Text style={{ color: '#94a3b8', fontStyle: 'italic' }}>
                No transaction movements recorded for this account during the selected period.
              </Text>
            </View>
          ) : (
            data.lines.map((line) => {
              const lineDrCr = line.balance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")
              const sourceLabel =
                line.source === "receipt"
                  ? "Receipt Voucher"
                  : line.source === "payment"
                  ? "Payment Voucher"
                  : line.source === "invoice"
                  ? "Tax Invoice"
                  : line.source === "bill"
                  ? "Vendor Bill"
                  : "Manual Journal"

              return (
                <View key={line.id} style={styles.tableRow}>
                  <Text style={[styles.valText, styles.colDate]}>
                    {format(new Date(line.date), "dd/MM/yyyy")}
                  </Text>
                  <Text style={[styles.valBold, styles.colRef]}>
                    {line.reference ?? "—"}
                  </Text>
                  <Text style={[styles.valText, styles.colNarration]}>
                    {line.narration || "—"}
                  </Text>
                  <Text style={[styles.badgeText, styles.colSource]}>
                    {sourceLabel}
                  </Text>
                  <Text style={[styles.valText, styles.colDebit, !line.debit ? styles.valEmpty : {}]}>
                    {line.debit ? fmt(line.debit) : "—"}
                  </Text>
                  <Text style={[styles.valText, styles.colCredit, !line.credit ? styles.valEmpty : {}]}>
                    {line.credit ? fmt(line.credit) : "—"}
                  </Text>
                  <Text style={[styles.valBold, styles.colBalance, { color: line.balance < 0 ? '#e11d48' : '#0f172a' }]}>
                    {fmt(line.balance)} {lineDrCr}
                  </Text>
                </View>
              )
            })
          )}

          {/* Closing Balance Row */}
          <View style={styles.closingRow}>
            <Text style={[styles.closingText, styles.colDate]}>
              {endDate ? format(endDate, "dd/MM/yyyy") : format(generatedAt, "dd/MM/yyyy")}
            </Text>
            <Text style={[styles.closingText, styles.colRef]}>CLOSING</Text>
            <Text style={[styles.closingText, styles.colNarration]}>
              Balance Carried Forward (C/F) · Total Movement: Debits {fmt(data.totalDebit)} | Credits {fmt(data.totalCredit)}
            </Text>
            <Text style={[styles.closingText, styles.colSource]}>—</Text>
            <Text style={[styles.closingText, styles.colDebit]}>{fmt(data.totalDebit)}</Text>
            <Text style={[styles.closingText, styles.colCredit]}>{fmt(data.totalCredit)}</Text>
            <Text style={[styles.closingText, styles.colBalance]}>
              {fmt(data.closingBalance)} {closingDrCr}
            </Text>
          </View>
        </View>

        {/* Audit & Bank Reconciliation Sign-off Section */}
        <View style={styles.signoffContainer} wrap={false}>
          <Text style={styles.signoffTitle}>Account Reconciliation Sign-Off & Verification</Text>
          <View style={styles.signoffGrid}>
            <View style={styles.signoffBox}>
              <Text style={styles.signoffRole}>Prepared By: Accountant</Text>
              <View style={styles.signoffLine} />
              <View style={styles.signoffMeta}>
                <Text style={styles.signoffLabel}>Signature: __________________</Text>
                <Text style={styles.signoffLabel}>Date: ___/___/2026</Text>
              </View>
            </View>

            <View style={styles.signoffBox}>
              <Text style={styles.signoffRole}>Reviewed By: Internal Auditor / Finance Mgr</Text>
              <View style={styles.signoffLine} />
              <View style={styles.signoffMeta}>
                <Text style={styles.signoffLabel}>Signature: __________________</Text>
                <Text style={styles.signoffLabel}>Date: ___/___/2026</Text>
              </View>
            </View>

            <View style={styles.signoffBox}>
              <Text style={styles.signoffRole}>Approved By: Managing Director / Partner</Text>
              <View style={styles.signoffLine} />
              <View style={styles.signoffMeta}>
                <Text style={styles.signoffLabel}>Signature: __________________</Text>
                <Text style={styles.signoffLabel}>Date: ___/___/2026</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            P.O. Box 4462 New Industrial Area, Um Al Quwain, U.A.E. | Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173 | Email: info@rockanyplus.com | Website: www.rockanyplus.com
          </Text>
          <Text
            style={styles.footerText}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  )
}

interface ConsolidatedLedgerDocumentProps {
  data: ConsolidatedLedgerResult
  startDate?: Date
  endDate?: Date
  fyLabel?: string
  generatedAt: Date
}

export function ConsolidatedLedgerDocument({
  data,
  startDate,
  endDate,
  fyLabel,
  generatedAt,
}: ConsolidatedLedgerDocumentProps) {
  const isEquilibrium = Math.abs(data.grandTotalDebit - data.grandTotalCredit) < 0.01

  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        {/* Document Header & Grand Summary */}
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>FULL GENERAL LEDGER REPORT</Text>
            <Text style={styles.accountSubtitle}>
              Consolidated Book of Accounts · {data.totalAccountsCount} Active Accounts with Movements
            </Text>
            <View style={styles.reportInfo}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Financial Year / Period</Text>
                <Text style={styles.infoValue}>
                  {fyLabel ? `${fyLabel} · ` : ""}
                  {startDate ? format(startDate, "dd/MM/yyyy") : "Start"}
                  {" to "}
                  {endDate ? format(endDate, "dd/MM/yyyy") : "Present"}
                </Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Generated Date</Text>
                <Text style={styles.infoValue}>{format(generatedAt, "dd/MM/yyyy HH:mm")}</Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Equilibrium Status</Text>
                <Text style={[styles.infoValue, { color: isEquilibrium ? '#059669' : '#e11d48' }]}>
                  {isEquilibrium ? "BALANCED" : "OUT OF BALANCE"}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.logoSection}>
            <Image src="https://utfs.io/f/b81177ad-61a8-444d-b6bd-b7bb5ff4f707-1k.png" style={styles.logo} />
            <Text style={[styles.companyInfo, { fontWeight: 'bold', color: '#1e293b' }]}>RCC (Rockany Construction Chemicals)</Text>
            <Text style={styles.companyInfo}>Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Website: www.rockanyplus.com</Text>
            <Text style={styles.companyInfo}>P.O. Box 4462, New Industrial Area, Um Al Quwain, U.A.E.</Text>
            <Text style={styles.companyInfo}>TRN: 104849910500001</Text>
          </View>
        </View>

        {/* System Grand Totals Strip */}
        <View style={styles.kpiStrip}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Active Accounts</Text>
            <Text style={styles.kpiValue}>{data.totalAccountsCount} Accounts</Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Grand Total Debits</Text>
            <Text style={[styles.kpiValue, { color: '#059669' }]}>AED {fmt(data.grandTotalDebit)}</Text>
          </View>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Grand Total Credits</Text>
            <Text style={[styles.kpiValue, { color: '#e11d48' }]}>AED {fmt(data.grandTotalCredit)}</Text>
          </View>
          <View style={[styles.kpiItem, styles.kpiItemLast]}>
            <Text style={styles.kpiLabel}>Equilibrium Verification</Text>
            <Text style={[styles.kpiValue, { color: isEquilibrium ? '#17686F' : '#e11d48' }]}>
              {isEquilibrium ? "BALANCED (0.00)" : `DIFF: AED ${fmt(Math.abs(data.grandTotalDebit - data.grandTotalCredit))}`}
            </Text>
          </View>
        </View>

        {/* Accounts Iteration */}
        {data.accounts.map((acc, accIdx) => {
          const isDebitNormal = ["ASSET", "EXPENSE"].includes(acc.accountType)
          const openingDrCr = acc.openingBalance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")
          const closingDrCr = acc.closingBalance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")

          return (
            <View key={acc.accountCode} style={{ marginBottom: 16 }} break={accIdx > 0}>
              {/* Account Banner */}
              <View
                style={{
                  backgroundColor: '#17686F',
                  paddingVertical: 5,
                  paddingHorizontal: 8,
                  borderRadius: 3,
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  marginBottom: 3,
                }}
              >
                <Text style={{ color: '#ffffff', fontWeight: 'bold', fontSize: 8.5 }}>
                  ▶ ACCOUNT: {acc.accountCode} — {acc.accountName} ({acc.accountType})
                </Text>
                <Text style={{ color: '#9df2dc', fontWeight: 'bold', fontSize: 7.5 }}>
                  {acc.lines.length} movement{acc.lines.length !== 1 ? "s" : ""}
                </Text>
              </View>

              {/* Table Header */}
              <View style={[styles.tableHeader, { backgroundColor: '#1e293b' }]}>
                <Text style={[styles.headerText, styles.colDate]}>Date</Text>
                <Text style={[styles.headerText, styles.colRef]}>Voucher / Ref #</Text>
                <Text style={[styles.headerText, styles.colNarration]}>Narration / Description</Text>
                <Text style={[styles.headerText, styles.colSource]}>Source Type</Text>
                <Text style={[styles.headerText, styles.colDebit]}>Debit (AED)</Text>
                <Text style={[styles.headerText, styles.colCredit]}>Credit (AED)</Text>
                <Text style={[styles.headerText, styles.colBalance]}>Balance (AED)</Text>
              </View>

              {/* Opening Balance Row */}
              <View style={styles.openingRow}>
                <Text style={[styles.valBold, styles.colDate]}>
                  {startDate ? format(startDate, "dd/MM/yyyy") : "—"}
                </Text>
                <Text style={[styles.valBold, styles.colRef]}>OPENING</Text>
                <Text style={[styles.valBold, styles.colNarration, { fontStyle: 'italic' }]}>
                  Balance Brought Forward (B/F)
                </Text>
                <Text style={[styles.valText, styles.colSource]}>—</Text>
                <Text style={[styles.valText, styles.colDebit]}>—</Text>
                <Text style={[styles.valText, styles.colCredit]}>—</Text>
                <Text
                  style={[
                    styles.valBold,
                    styles.colBalance,
                    { color: acc.openingBalance < 0 ? '#e11d48' : '#0f172a' },
                  ]}
                >
                  {fmt(acc.openingBalance)} {openingDrCr}
                </Text>
              </View>

              {/* Transaction Lines */}
              {acc.lines.map((line) => {
                const lineDrCr = line.balance >= 0 ? (isDebitNormal ? "DR" : "CR") : (isDebitNormal ? "CR" : "DR")
                const sourceLabel =
                  line.source === "receipt"
                    ? "Receipt Voucher"
                    : line.source === "payment"
                    ? "Payment Voucher"
                    : line.source === "invoice"
                    ? "Tax Invoice"
                    : line.source === "bill"
                    ? "Vendor Bill"
                    : "Manual Journal"

                return (
                  <View key={line.id} style={styles.tableRow}>
                    <Text style={[styles.valText, styles.colDate]}>
                      {format(new Date(line.date), "dd/MM/yyyy")}
                    </Text>
                    <Text style={[styles.valBold, styles.colRef]}>{line.reference ?? "—"}</Text>
                    <Text style={[styles.valText, styles.colNarration]}>{line.narration || "—"}</Text>
                    <Text style={[styles.badgeText, styles.colSource]}>{sourceLabel}</Text>
                    <Text style={[styles.valText, styles.colDebit, !line.debit ? styles.valEmpty : {}]}>
                      {line.debit ? fmt(line.debit) : "—"}
                    </Text>
                    <Text style={[styles.valText, styles.colCredit, !line.credit ? styles.valEmpty : {}]}>
                      {line.credit ? fmt(line.credit) : "—"}
                    </Text>
                    <Text
                      style={[
                        styles.valBold,
                        styles.colBalance,
                        { color: line.balance < 0 ? '#e11d48' : '#0f172a' },
                      ]}
                    >
                      {fmt(line.balance)} {lineDrCr}
                    </Text>
                  </View>
                )
              })}

              {/* Closing Balance Row */}
              <View style={[styles.closingRow, { backgroundColor: '#17686F' }]}>
                <Text style={[styles.closingText, styles.colDate]}>
                  {endDate ? format(endDate, "dd/MM/yyyy") : format(generatedAt, "dd/MM/yyyy")}
                </Text>
                <Text style={[styles.closingText, styles.colRef]}>CLOSING</Text>
                <Text style={[styles.closingText, styles.colNarration]}>
                  Total Debits: {fmt(acc.totalDebit)} | Total Credits: {fmt(acc.totalCredit)}
                </Text>
                <Text style={[styles.closingText, styles.colSource]}>—</Text>
                <Text style={[styles.closingText, styles.colDebit]}>{fmt(acc.totalDebit)}</Text>
                <Text style={[styles.closingText, styles.colCredit]}>{fmt(acc.totalCredit)}</Text>
                <Text style={[styles.closingText, styles.colBalance]}>
                  {fmt(acc.closingBalance)} {closingDrCr}
                </Text>
              </View>
            </View>
          )
        })}

        {/* Audit Sign-off at the conclusion of the General Ledger */}
        <View style={styles.signoffContainer} wrap={false}>
          <Text style={styles.signoffTitle}>Annual / Period General Ledger Sign-Off & Verification</Text>
          <View style={styles.signoffGrid}>
            <View style={styles.signoffBox}>
              <Text style={styles.signoffRole}>Prepared By: Accountant</Text>
              <View style={styles.signoffLine} />
              <View style={styles.signoffMeta}>
                <Text style={styles.signoffLabel}>Signature: __________________</Text>
                <Text style={styles.signoffLabel}>Date: ___/___/2026</Text>
              </View>
            </View>

            <View style={styles.signoffBox}>
              <Text style={styles.signoffRole}>Reviewed By: Internal Auditor / Finance Mgr</Text>
              <View style={styles.signoffLine} />
              <View style={styles.signoffMeta}>
                <Text style={styles.signoffLabel}>Signature: __________________</Text>
                <Text style={styles.signoffLabel}>Date: ___/___/2026</Text>
              </View>
            </View>

            <View style={styles.signoffBox}>
              <Text style={styles.signoffRole}>Approved By: Managing Director / Partner</Text>
              <View style={styles.signoffLine} />
              <View style={styles.signoffMeta}>
                <Text style={styles.signoffLabel}>Signature: __________________</Text>
                <Text style={styles.signoffLabel}>Date: ___/___/2026</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            P.O. Box 4462 New Industrial Area, Um Al Quwain, U.A.E. | Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173 | Email: info@rockanyplus.com | Website: www.rockanyplus.com
          </Text>
          <Text
            style={styles.footerText}
            render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
          />
        </View>
      </Page>
    </Document>
  )
}
