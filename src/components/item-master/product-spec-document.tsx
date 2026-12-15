import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: "Helvetica", fontSize: 10, color: "#27272a", backgroundColor: "#ffffff" },
  header: { flexDirection: "row", justifyContent: "space-between", marginBottom: 30, borderBottomWidth: 1, borderBottomColor: "#18181b", paddingBottom: 20 },
  title: { fontSize: 24, fontWeight: "bold", color: "#09090b", marginBottom: 4 },
  subtitle: { color: "#71717a", textTransform: "uppercase", letterSpacing: 2, fontSize: 8 },
  table: { display: "flex", width: "auto", marginTop: 10 },
  tableRow: { flexDirection: "row", borderBottomColor: "#f4f4f5", borderBottomWidth: 1, paddingVertical: 10, alignItems: "center" },
  tableHead: { backgroundColor: "#fafafa", borderTopColor: "#18181b", borderTopWidth: 2, borderBottomColor: "#18181b", borderBottomWidth: 1 },
  // Product Spec specific columns
  col1: { width: "10%", textAlign: "center", fontSize: 8, fontWeight: "bold" },
  col2: { width: "40%", paddingLeft: 10, fontWeight: "bold" },
  col3: { width: "20%", paddingLeft: 10, fontSize: 8 },
  col4: { width: "30%", paddingLeft: 10, color: "#52525b", fontStyle: 'normal' },
  footer: { position: "absolute", bottom: 40, left: 40, right: 40, borderTopWidth: 1, borderTopColor: "#e4e4e7", paddingTop: 10, flexDirection: "row", justifyContent: "space-between", color: "#a1a1aa", fontSize: 7, textTransform: "uppercase", letterSpacing: 1 },
})

export const ProductSpecDocument = ({ item, boqItems }: { item: { itemCode: string; drawingNo: string | null; revision: number; description: string | null }; boqItems: { qty: number; materialDescription: string; stockCode: string | null; additionalInfo: string | null }[] }) => {
  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>PRODUCT SPEC / BOQ</Text>
            <Text style={styles.subtitle}>Rockany Construction Chemicals - CHEMICAL 360</Text>
          </View>
          <View style={{ textAlign: "right", marginTop: 4 }}>
            <Text style={{ fontWeight: "bold", fontSize: 12 }}>{item.itemCode}</Text>
            <Text style={{ color: "#71717a", fontSize: 9 }}>DRAWING {item.drawingNo || "—"} REV {item.revision}</Text>
            <Text style={{ color: "#71717a", fontSize: 9, marginTop: 4, maxWidth: 150 }}>{item.description || ""}</Text>
          </View>
        </View>

        {/* Info */}
        <View style={{ marginBottom: 20 }}>
          <Text style={{ fontSize: 10, color: "#71717a", marginBottom: 4 }}>BILL OF QUANTITIES</Text>
        </View>

        {/* Table */}
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHead]}>
             <Text style={styles.col1}>QTY</Text>
             <Text style={styles.col2}>MATERIAL DESCRIPTION</Text>
             <Text style={styles.col3}>STOCK CODE</Text>
             <Text style={styles.col4}>ADDITIONAL INFO</Text>
          </View>
          {boqItems.map((boq, idx) => (
            <View key={idx} style={styles.tableRow}>
              <Text style={styles.col1}>{boq.qty}</Text>
              <Text style={styles.col2}>{boq.materialDescription}</Text>
              <Text style={styles.col3}>{boq.stockCode || "—"}</Text>
              <Text style={styles.col4}>{boq.additionalInfo || "—"}</Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text>P.O. Box 4462 New Industrial Area, Um Al Quwain, U.A.E. | Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173 | Email: info@rockanyplus.com | Website: www.rockanyplus.com</Text>
          <Text>PAGE 1 OF 1</Text>
        </View>
      </Page>
    </Document>
  )
}
