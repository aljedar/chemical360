import * as React from "react"
import { formatSignatureDate } from "@/lib/utils/format-signature-date"
import { Document, Page, Text, View, StyleSheet, Font, Image } from "@react-pdf/renderer"
import { format } from "date-fns"
import type { SubledgerSummaryItem } from "@/app/actions/reports"

Font.register({
  family: 'Helvetica',
  fonts: [
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFqL_OWxPt3bztM.ttf' },
    { src: 'https://fonts.gstatic.com/s/helveticaneue/v70/1Ptsg8zYS_SKggPNyCg4TYFqL_OWxPt3bztM.ttf', fontWeight: 'bold' }
  ]
})

const styles = StyleSheet.create({
  page: {
    padding: 40,
    backgroundColor: '#ffffff',
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: '#334155'
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 40,
  },
  titleSection: {
    width: '60%',
    textAlign: 'left',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  reportInfo: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: 20,
  },
  infoGroup: {
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 7,
    color: '#94a3b8',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 9,
    color: '#334155',
    fontWeight: 'bold',
  },
  logoSection: {
    width: '40%',
    alignItems: 'flex-end',
    textAlign: 'right',
  },
  logo: {
    width: 120,
    marginBottom: 10,
  },
  companyInfo: {
    color: '#64748b',
    fontSize: 8,
    lineHeight: 1.4,
    textAlign: 'right',
  },
  table: {
    width: '100%',
  },
  tableHeader: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#cbd5e1',
    paddingBottom: 6,
    marginBottom: 6,
  },
  headerText: {
    fontSize: 7,
    color: '#64748b',
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
    paddingVertical: 6,
  },
  colCode: { width: '15%' },
  colName: { width: '35%' },
  colOpening: { width: '12%', textAlign: 'right' },
  colDebit: { width: '12%', textAlign: 'right' },
  colCredit: { width: '12%', textAlign: 'right' },
  colClosing: { width: '14%', textAlign: 'right' },
  valText: {
    fontSize: 8,
    color: '#334155',
  },
  valBold: {
    fontSize: 8,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  valEmpty: {
    color: '#cbd5e1',
  },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
  },
  signatureSection: {
    marginTop: 40,
    width: 200,
  },
  signatureImage: {
    width: 150,
    height: 60,
    marginBottom: 5,
    objectFit: 'contain',
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: '#cbd5e1',
    paddingTop: 5,
  },
  signatureText: {
    fontSize: 8,
    color: '#64748b',
    textAlign: 'center',
  },
  pageNumber: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    fontSize: 8,
    color: '#94a3b8',
  }
})

interface SubledgerDocumentProps {
  data: SubledgerSummaryItem[];
  startDate?: Date;
  endDate?: Date;
  generatedAt: Date;
}

export function SubledgerDocument({ data, startDate, endDate, generatedAt }: SubledgerDocumentProps) {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.titleSection}>
            <Text style={styles.title}>SUBLEDGER REPORT</Text>
            <View style={styles.reportInfo}>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Period</Text>
                <Text style={styles.infoValue}>
                  {startDate ? format(startDate, "dd MMM yyyy") : "Start"} 
                  {" - "}
                  {endDate ? format(endDate, "dd MMM yyyy") : "Present"}
                </Text>
              </View>
              <View style={styles.infoGroup}>
                <Text style={styles.infoLabel}>Generated</Text>
                <Text style={styles.infoValue}>{format(generatedAt, "dd MMM yyyy")}</Text>
              </View>
            </View>
          </View>
          
          <View style={styles.logoSection}>
            <Image src="https://utfs.io/f/b81177ad-61a8-444d-b6bd-b7bb5ff4f707-1k.png" style={styles.logo} />
            <Text style={[styles.companyInfo, { fontWeight: 'bold', color: '#1e293b' }]}>JSF ( Jedar Steel Factory)</Text>
            <Text style={styles.companyInfo}>Phone: 056 225 9998 | Website: jsfgroups.com</Text>
            <Text style={styles.companyInfo}>Sector 5 Plot 1203 - Etihad Street</Text>
            <Text style={styles.companyInfo}>Umm Al Thuoob - Area 1 - Emirate of Umm Al Quwain</Text>
            <Text style={styles.companyInfo}>TRN: 104849910500001</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.headerText, styles.colCode]}>Account Code</Text>
            <Text style={[styles.headerText, styles.colName]}>Account Name</Text>
            <Text style={[styles.headerText, styles.colOpening]}>Opening</Text>
            <Text style={[styles.headerText, styles.colDebit]}>Debit</Text>
            <Text style={[styles.headerText, styles.colCredit]}>Credit</Text>
            <Text style={[styles.headerText, styles.colClosing]}>Closing</Text>
          </View>

          {Object.entries(
            data.reduce((acc, row) => {
              const group = row.parentCode ? `${row.parentCode} ${row.parentName || ''}`.trim() : (row.subType || "UNCATEGORIZED");
              if (!acc[group]) acc[group] = [];
              acc[group].push(row);
              return acc;
            }, {} as Record<string, typeof data>)
          ).map(([groupName, rows]) => (
            <React.Fragment key={groupName}>
              <View style={[styles.tableRow, { backgroundColor: '#f8fafc', borderBottomColor: '#cbd5e1' }]}>
                <Text style={[styles.headerText, { width: '100%', paddingLeft: 4, color: '#134645' }]}>{groupName}</Text>
              </View>
              {rows.map((row) => (
                <View key={row.id} style={styles.tableRow}>
                  <Text style={[styles.valText, styles.colCode]}>{row.accountNumber}</Text>
                  <Text style={[styles.valText, styles.colName, { paddingLeft: 8 }]}>{row.name}</Text>
                  <Text style={[styles.valText, styles.colOpening]}>
                    {row.openingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </Text>
                  <Text style={[
                    styles.valText, 
                    styles.colDebit,
                    !row.totalDebit ? styles.valEmpty : {}
                  ]}>
                    {row.totalDebit ? row.totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                  </Text>
                  <Text style={[
                    styles.valText, 
                    styles.colCredit,
                    !row.totalCredit ? styles.valEmpty : {}
                  ]}>
                    {row.totalCredit ? row.totalCredit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "-"}
                  </Text>
                  <Text style={[styles.valBold, styles.colClosing]}>
                    {row.closingBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </Text>
                </View>
              ))}
            </React.Fragment>
          ))}
        </View>

        <View style={styles.footer} fixed>
          <View style={styles.signatureSection}>
            <View style={{ flexDirection: "row", alignItems: "center", height: 50, paddingHorizontal: 6, paddingTop: 5 }}>
              <Image src="https://utfs.io/f/b45eb38e-0b0c-43f1-b1e6-4299b9cf9540-n7x57f.png" style={{ width: 60, height: 40, objectFit: "contain" }} />
              <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by Authorized Representative</Text>
                <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(new Date())}</Text>
              </View>
            </View>
          </View>
          <Text style={styles.pageNumber} render={({ pageNumber, totalPages }) => (
            `Page ${pageNumber} of ${totalPages}`
          )} />
        </View>
      </Page>
    </Document>
  )
}
