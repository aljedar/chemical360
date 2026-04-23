import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { format } from 'date-fns'

export const exportManufacturingSheetPDF = (sheet: any) => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const sheetNum = (sheet.sheetNumber || 'MSHT-UNKNOWN').replace(/[\/\\]/g, '-')
  const fileName = `${sheetNum}_Rev${sheet.revision ?? 0}.pdf`

  // --- METADATA ---
  doc.setProperties({
    title: fileName,
    subject: `Manufacturing Sheet ${sheetNum}`,
    author: 'ARC CRM',
    creator: 'ARC CRM'
  })

  // --- HEADER SECTION ---
  doc.setFillColor(23, 104, 111) // #17686F
  doc.rect(0, 0, pageWidth, 40, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('MANUFACTURING SHEET', 15, 20)
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Sheet N°: ${sheet.sheetNumber}`, 15, 30)
  const status = sheet.isBoughtProduct ? 'BOUGHT PRODUCT' : 'MANUFACTURED PRODUCT'
  doc.text(`Type: ${status}`, 15, 35)
  
  doc.text(`Date Printed: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, pageWidth - 15, 35, { align: 'right' })

  let y = 50

  // --- PRODUCT INFO SECTION ---
  doc.setTextColor(23, 104, 111)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('PRODUCT SPECIFICATIONS', 15, y)
  
  // Status Badge in PDF
  doc.setFillColor(sheet.isBoughtProduct ? 5 : 23, sheet.isBoughtProduct ? 150 : 104, sheet.isBoughtProduct ? 105 : 111) // Emerald or Teal
  doc.rect(pageWidth - 65, y - 5, 50, 7, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(8)
  doc.text(status, pageWidth - 40, y, { align: 'center' })

  y += 10

  const productInfo = [
    ['Product Code:', sheet.itemMaster?.itemCode || 'N/A', 'Category:', sheet.itemMaster?.category || 'N/A'],
    ['Drawing N°:', sheet.itemMaster?.drawingNo || 'N/A', 'Rev:', `V${sheet.itemMaster?.revision || 0}`],
    ['Lead Time:', sheet.itemMaster?.leadTime || 'Not Set', 'Est. Cost:', `AED ${sheet.itemMaster?.totalCost || 0}`]
  ]

  autoTable(doc, {
    startY: y,
    head: [],
    body: productInfo,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 30 },
      1: { fontStyle: 'bold', cellWidth: 60 },
      2: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 30 },
      3: { fontStyle: 'bold' }
    }
  })
  
  y = (doc as any).lastAutoTable.finalY + 10

  doc.setFontSize(9)
  doc.setTextColor(100, 100, 100)
  doc.text('Description:', 15, y)
  doc.setTextColor(0, 0, 0)
  doc.setFont('helvetica', 'normal')
  const splitDesc = doc.splitTextToSize(sheet.itemMaster?.description || 'No description provided.', pageWidth - 30)
  doc.text(splitDesc, 45, y)
  y += (splitDesc.length * 5) + 10

  // --- SUB-ASSEMBLIES ---
  if (sheet.subAssemblies && sheet.subAssemblies.length > 0) {
    doc.setTextColor(23, 104, 111)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('SUB-ASSEMBLY REFERENCES', 15, y)
    
    autoTable(doc, {
      startY: y + 3,
      head: [['Dwg N°', 'Rev', 'Details']],
      body: sheet.subAssemblies.map((s: any) => [s.referenceDrawingNo, `V${s.revision}`, s.details || '-']),
      styles: { fontSize: 8 },
      headStyles: { fillStyle: [23, 104, 111] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

  // --- OPERATIONS ---
  if (sheet.operations && sheet.operations.length > 0) {
    doc.setTextColor(23, 104, 111)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('MANUFACTURING OPERATIONS', 15, y)
    
    autoTable(doc, {
      startY: y + 3,
      head: [['Step', 'Operation', 'Machine ID', 'Unit', 'Qty', 'Details']],
      body: sheet.operations.map((o: any) => [o.stepNo, o.operation, o.machineId || '-', o.unit, o.qtyPerUnit, o.details || '-']),
      styles: { fontSize: 8 },
      headStyles: { fillStyle: [23, 104, 111] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

  // --- OUTSOURCED ---
  if (sheet.outsourced && sheet.outsourced.length > 0) {
    doc.setTextColor(23, 104, 111)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('OUTSOURCED SERVICES', 15, y)
    
    autoTable(doc, {
      startY: y + 3,
      head: [['Step', 'Service Code', 'Type', 'Details']],
      body: sheet.outsourced.map((o: any) => [o.stepNo, o.itemMaster?.itemCode || '-', o.serviceType || '-', o.details || '-']),
      styles: { fontSize: 8 },
      headStyles: { fillStyle: [255, 193, 7] } // Amber for outsourced
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

  // --- BOQ ---
  if (sheet.boq && sheet.boq.length > 0) {
    doc.setTextColor(23, 104, 111)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('BILL OF QUANTITIES (BOQ)', 15, y)
    
    autoTable(doc, {
      startY: y + 3,
      head: [['Family', 'Item Code', 'Description', 'Qty', 'Details']],
      body: sheet.boq.map((b: any) => [b.family, b.itemMaster?.itemCode, b.itemMaster?.description, b.qty, b.details || '-']),
      styles: { fontSize: 8 },
      headStyles: { fillStyle: [23, 104, 111] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

  // --- FOOTER ---
  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' })
    doc.text('ARC CRM - Engineering Registry Module', 15, doc.internal.pageSize.getHeight() - 10)
  }

  // --- SAVE (Robust Manual Method) ---
  console.log('Generating PDF:', fileName)
  const blob = doc.output('blob')
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
