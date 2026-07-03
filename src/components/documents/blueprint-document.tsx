/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"

const styles = StyleSheet.create({
  page: {
    padding: 60,
    fontFamily: "Helvetica",
    color: "#0f172a",
    backgroundColor: "#ffffff",
  },
  header: {
    marginBottom: 40,
    borderBottomWidth: 3,
    borderBottomColor: "#134645",
    paddingBottom: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    letterSpacing: -1,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 10,
    color: "#134645",
    textTransform: "uppercase",
    letterSpacing: 4,
    fontWeight: "bold",
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#134645",
    textTransform: "uppercase",
    letterSpacing: 1,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#134645",
    paddingLeft: 10,
  },
  description: {
    fontSize: 10,
    lineHeight: 1.6,
    color: "#64748b",
    marginBottom: 15,
  },
  moduleBox: {
    backgroundColor: "#f8fafc",
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  moduleTitle: {
    fontSize: 11,
    fontWeight: "bold",
    marginBottom: 5,
    textTransform: "uppercase",
  },
  pointRow: {
    flexDirection: "row",
    marginBottom: 4,
    alignItems: "center",
  },
  bullet: {
    width: 10,
    fontSize: 10,
    color: "#134645",
  },
  pointText: {
    fontSize: 9,
    color: "#475569",
    fontWeight: "bold",
  },
  footer: {
    position: "absolute",
    bottom: 40,
    left: 60,
    right: 60,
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
  const sections = [
    {
      title: "Command Center",
      description: "The core monitoring module for the ARC system.",
      points: ["Real-time Activity Feed", "Strategic Revenue Metrics", "Job Order Status Matrix"]
    },
    {
      title: "Engineering (Item Master)",
      description: "Technical foundation for materials and assembly logic.",
      points: ["SKU Specification Management", "Multi-level Bill of Materials", "Standardized Unit Controls"]
    },
    {
      title: "Commercial (Quotations)",
      description: "Sales lifecycle management from enquiry to proforma.",
      points: ["Version-Controlled Quotations", "Client Interaction Log", "Proforma Generation Protocol"]
    },
    {
        title: "Logistics (Delivery)",
        description: "Standardized dispatch and material handover protocols.",
        points: ["Delivery Order Generation", "Remaining Balance Tracking", "Legal Terms Compliance"]
    },
    {
        title: "Finance (Settlement)",
        description: "Automated billing and financial audit trails.",
        points: ["Tax Invoice Compliance", "Electronic Ledger Audit", "Payment Status Monitoring"]
    }
  ]

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.title}>System Manual</Text>
          <Text style={styles.subtitle}>Jedar Steel Factory - ARC Blueprint</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Executive Overview</Text>
          <Text style={styles.description}>
            The ARC (Advanced Resource & Commerce) system is a high-performance ERP/CRM hybrid 
            specifically engineered for industrial manufacturing and sales excellence. 
            This manual outlines the core operational nodes and the technical integrity of the platform.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Operational Modules</Text>
          {sections.map((s, i) => (
            <View key={i} style={styles.moduleBox} wrap={false}>
              <Text style={styles.moduleTitle}>{s.title}</Text>
              <Text style={styles.description}>{s.description}</Text>
              {s.points.map((p, pi) => (
                <View key={pi} style={styles.pointRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.pointText}>{p.toUpperCase()}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text>Jedar Steel Factory - ARC Manual v1.0</Text>
          <Text>CONFIDENTIAL DOCUMENT</Text>
        </View>
      </Page>
    </Document>
  )
}
