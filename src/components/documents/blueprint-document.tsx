/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontFamily: "Helvetica",
    color: "#0f172a",
    backgroundColor: "#ffffff",
  },
  coverPage: {
    padding: 60,
    backgroundColor: "#17686F",
    color: "#ffffff",
    justifyContent: "center",
    alignItems: "center",
  },
  coverTitle: {
    fontSize: 42,
    fontWeight: "bold",
    marginBottom: 20,
    textAlign: "center",
  },
  coverSubtitle: {
    fontSize: 16,
    letterSpacing: 4,
    textTransform: "uppercase",
    textAlign: "center",
    opacity: 0.9,
  },
  header: {
    marginBottom: 30,
    borderBottomWidth: 3,
    borderBottomColor: "#17686F",
    paddingBottom: 15,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    letterSpacing: -1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    color: "#17686F",
    textTransform: "uppercase",
    letterSpacing: 3,
    fontWeight: "bold",
  },
  
  // Flowchart Styles
  flowContainer: {
    marginTop: 20,
    flexDirection: "column",
    alignItems: "center",
  },
  flowRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  flowNode: {
    backgroundColor: "#f8fafc",
    borderWidth: 2,
    borderColor: "#17686F",
    borderRadius: 8,
    padding: 15,
    width: 220,
    alignItems: "center",
  },
  flowNodeTitle: {
    fontSize: 12,
    fontWeight: "bold",
    color: "#17686F",
    textTransform: "uppercase",
    marginBottom: 5,
  },
  flowNodeDesc: {
    fontSize: 9,
    color: "#475569",
    textAlign: "center",
  },
  flowArrowDown: {
    fontSize: 20,
    color: "#94a3b8",
    marginBottom: 15,
    textAlign: "center",
  },
  
  // Setup Guide Styles
  setupStep: {
    flexDirection: "row",
    marginBottom: 25,
    backgroundColor: "#f8fafc",
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#17686F",
  },
  stepNumber: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#17686F",
    marginRight: 15,
    width: 30,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginBottom: 5,
    color: "#0f172a",
  },
  stepDesc: {
    fontSize: 10,
    lineHeight: 1.5,
    color: "#64748b",
  },
  
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    color: "#94a3b8",
    fontSize: 8,
    textTransform: "uppercase",
    letterSpacing: 1,
  }
})

export const BlueprintDocument = () => {
  return (
    <Document>
      {/* PAGE 1: COVER */}
      <Page size="A4" style={styles.coverPage}>
        <Text style={styles.coverTitle}>CHEMICAL 360</Text>
        <Text style={styles.coverSubtitle}>Operational Flowchart & Setup Guide</Text>
        <View style={{ marginTop: 60, opacity: 0.7 }}>
          <Text style={{ fontSize: 10, letterSpacing: 2 }}>JEDAR STEEL FACTORY</Text>
        </View>
      </Page>

      {/* PAGE 2: FLOWCHART */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>System Architecture</Text>
          <Text style={styles.subtitle}>End-to-End Operational Flowchart</Text>
        </View>

        <View style={styles.flowContainer}>
          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>1. CRM / Lead Generation</Text>
            <Text style={styles.flowNodeDesc}>Client Enquiries are logged into the system.</Text>
          </View>
          <Text style={styles.flowArrowDown}>↓</Text>
          
          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>2. Engineering & BOM</Text>
            <Text style={styles.flowNodeDesc}>Create Items and link raw materials (Bill of Materials).</Text>
          </View>
          <Text style={styles.flowArrowDown}>↓</Text>

          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>3. Sales Quotation</Text>
            <Text style={styles.flowNodeDesc}>Generate formal quotation based on Engineering BOM.</Text>
          </View>
          <Text style={styles.flowArrowDown}>↓</Text>

          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>4. Job Order Execution</Text>
            <Text style={styles.flowNodeDesc}>Approved quotes convert to Job Orders for production.</Text>
          </View>
          <Text style={styles.flowArrowDown}>↓</Text>

          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>5. Procurement & Inventory</Text>
            <Text style={styles.flowNodeDesc}>Purchase Orders (PO), Goods Receipt (GRN), and Material Issue (MIN).</Text>
          </View>
          <Text style={styles.flowArrowDown}>↓</Text>

          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>6. Delivery & Dispatch</Text>
            <Text style={styles.flowNodeDesc}>Finished goods dispatched via Delivery Orders (DO).</Text>
          </View>
          <Text style={styles.flowArrowDown}>↓</Text>

          <View style={styles.flowNode}>
            <Text style={styles.flowNodeTitle}>7. Financial Settlement</Text>
            <Text style={styles.flowNodeDesc}>Tax Invoices generated, leading to Accounts Receivable and Ledger Posts.</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>CHEMICAL 360 System Manual</Text>
          <Text>Page 2</Text>
        </View>
      </Page>

      {/* PAGE 3: SETUP GUIDE */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>Implementation Setup</Text>
          <Text style={styles.subtitle}>Step-by-Step Configuration Guide</Text>
        </View>

        <View style={styles.setupStep} wrap={false}>
          <Text style={styles.stepNumber}>1</Text>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Company Settings & Users</Text>
            <Text style={styles.stepDesc}>Navigate to the Admin Settings. Configure your organization's legal name, TRN (Tax Registration Number), and upload your branding. Add system users and assign roles (Sales, Engineering, Accounting).</Text>
          </View>
        </View>

        <View style={styles.setupStep} wrap={false}>
          <Text style={styles.stepNumber}>2</Text>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Chart of Accounts Configuration</Text>
            <Text style={styles.stepDesc}>Go to Accounts &gt; Chart of Accounts. The system comes pre-seeded with standard GAAP ledgers. Add custom bank accounts, operational expense accounts, and inventory asset accounts specific to your workflow.</Text>
          </View>
        </View>

        <View style={styles.setupStep} wrap={false}>
          <Text style={styles.stepNumber}>3</Text>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Item Master & Engineering Base</Text>
            <Text style={styles.stepDesc}>Navigate to Item Master. Add your core raw materials (e.g., steel plates, bolts) and finished products. Define exact Bill of Materials (BOM) so the system can cost correctly during quotations.</Text>
          </View>
        </View>

        <View style={styles.setupStep} wrap={false}>
          <Text style={styles.stepNumber}>4</Text>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Client & Supplier Registries</Text>
            <Text style={styles.stepDesc}>Import or manually add your key Clients and Suppliers. Ensure their billing addresses and VAT/TRN numbers are accurate for compliance on upcoming Tax Invoices and Purchase Orders.</Text>
          </View>
        </View>

        <View style={styles.setupStep} wrap={false}>
          <Text style={styles.stepNumber}>5</Text>
          <View style={styles.stepContent}>
            <Text style={styles.stepTitle}>Inventory Opening Balances</Text>
            <Text style={styles.stepDesc}>Perform an initial stock count. Navigate to Stock Audit and enter opening stock levels for your raw materials. The system will automatically post an opening balance journal entry to Inventory Asset vs Opening Equity.</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text>CHEMICAL 360 System Manual</Text>
          <Text>Page 3</Text>
        </View>
      </Page>
    </Document>
  )
}
