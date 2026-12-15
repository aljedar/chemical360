/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { Page, Text, View, Document, StyleSheet } from '@react-pdf/renderer';

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
    color: '#1a1a1a',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 40,
    borderBottomWidth: 2,
    borderBottomColor: '#000',
    paddingBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  logoContainer: {
    textAlign: 'right',
  },
  companyName: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    marginBottom: 8,
    color: '#666',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  addressBox: {
    width: '45%',
  },
  infoBox: {
    width: '45%',
    textAlign: 'right',
  },
  table: {
    marginTop: 20,
    // FIX: was borderColor:'#e5e5e5' (near-white) — invisible in PDF
    borderWidth: 1,
    borderColor: '#000000',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f9f9f9',
    // FIX: was borderBottomColor:'#e5e5e5' — invisible in PDF
    borderBottomWidth: 1,
    borderBottomColor: '#000000',
    padding: 8,
    fontWeight: 'bold',
  },
  tableRow: {
    flexDirection: 'row',
    // FIX: was borderBottomColor:'#f1f1f1' (near-white) — invisible in PDF
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc',
    padding: 8,
  },
  colDesc: { width: '70%' },
  colQty: { width: '30%', textAlign: 'right' },
  footer: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    right: 40,
    textAlign: 'center',
    color: '#999',
    fontSize: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    paddingTop: 10,
  },
  signatureSection: {
    marginTop: 60,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  signatureLine: {
    width: '40%',
    borderTopWidth: 1,
    borderTopColor: '#000',
    textAlign: 'center',
    paddingTop: 5,
  }
});

export const DeliveryOrderDocument = ({ jobOrder }: { jobOrder: any }) => (
  <Document>
    <Page size="A4" style={styles.page}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Delivery Order</Text>
          <Text style={{ marginTop: 5 }}>DO-{jobOrder.id.slice(0, 8).toUpperCase()}</Text>
        </View>
        <View style={styles.logoContainer}>
          <Text style={styles.companyName}>Rockany Construction Chemicals - CHEMICAL 360</Text>
          <Text>Dubai Industrial City, UAE</Text>
          <Text>TRN: 100234567890003</Text>
        </View>
      </View>

      {/* Addresses */}
      <View style={styles.row}>
        <View style={styles.addressBox}>
          <Text style={styles.sectionTitle}>Ship To:</Text>
          <Text style={{ fontSize: 12, fontWeight: 'bold' }}>{jobOrder.quotation.enquiry.client.name}</Text>
          <Text>{jobOrder.quotation.enquiry.client.email}</Text>
          <Text>{jobOrder.quotation.enquiry.client.email}</Text>
          <Text>{jobOrder.quotation.enquiry.client.phone}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.sectionTitle}>Order Information:</Text>
          <Text>Date: {new Date().toLocaleDateString()}</Text>
          <Text>Job Ref: JO-{jobOrder.id.slice(0, 8).toUpperCase()}</Text>
          <Text>Enquiry: {jobOrder.quotation.enquiry.enquiryNumber}</Text>
        </View>
      </View>

      {/* Items Table */}
      <View style={styles.table}>
        <View style={styles.tableHeader}>
          <Text style={styles.colDesc}>DESCRIPTION</Text>
          <Text style={styles.colQty}>QTY</Text>
        </View>
        {jobOrder.quotation.quotationItems.map((item: any) => (
          <View key={item.id} style={styles.tableRow}>
            <View style={styles.colDesc}>
              <Text style={{ fontWeight: 'bold' }}>{item.name}</Text>
              <Text style={{ fontSize: 8, color: '#666', marginTop: 2 }}>{item.spec}</Text>
            </View>
            <Text style={styles.colQty}>{item.qty}</Text>
          </View>
        ))}
      </View>

      <View style={{ marginTop: 40 }}>
         <Text style={styles.sectionTitle}>Notes:</Text>
         <Text>Please inspect items upon delivery. Any discrepancies must be reported within 24 hours.</Text>
      </View>

      {/* Signatures */}
      <View style={styles.signatureSection}>
        <View style={styles.signatureLine}>
          <Text>Authorized Signature</Text>
        </View>
        <View style={styles.signatureLine}>
          <Text>Receiver&apos;s Signature / Stamp</Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text>P.O. Box 4462 New Industrial Area, Um Al Quwain, U.A.E. | Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173 | Email: info@rockanyplus.com | Website: www.rockanyplus.com</Text>
      </View>
    </Page>
  </Document>
);
