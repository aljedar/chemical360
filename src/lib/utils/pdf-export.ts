import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { format } from 'date-fns'

export const exportManufacturingSheetPDF = (sheet: any) => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const sheetNum = (sheet.sheetNumber || 'MSHT-UNKNOWN').replace(/[\/\\]/g, '-')
  const fileName = `${sheetNum}_Rev${sheet.revision ?? 0}.pdf`

  doc.setProperties({
    title: fileName,
    subject: `Manufacturing Sheet ${sheetNum}`,
    author: 'Rockany Construction Chemicals - CHEMICAL 360',
    creator: 'Rockany Construction Chemicals - CHEMICAL 360'
  })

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

  doc.setTextColor(23, 104, 111)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('PRODUCT SPECIFICATIONS', 15, y)
  
  doc.setFillColor(sheet.isBoughtProduct ? 5 : 23, sheet.isBoughtProduct ? 150 : 104, sheet.isBoughtProduct ? 105 : 111)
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
      headStyles: { fillColor: [23, 104, 111] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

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
      headStyles: { fillColor: [23, 104, 111] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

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
      headStyles: { fillColor: [255, 193, 7] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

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
      headStyles: { fillColor: [23, 104, 111] }
    })
    y = (doc as any).lastAutoTable.finalY + 10
  }

  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' })
    doc.text('Rockany Construction Chemicals - CHEMICAL 360 - Engineering Registry Module', 15, doc.internal.pageSize.getHeight() - 10)
  }

  doc.save(fileName)
}

export const exportSupplierAuditPDF = (supplier: any, auditLogs: any[]) => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const fileName = `Supplier_Audit_${supplier.supplierCode || 'PENDING'}.pdf`

  doc.setProperties({
    title: fileName,
    subject: `Supplier Audit Report - ${supplier.name}`,
    author: 'Rockany Construction Chemicals - CHEMICAL 360',
    creator: 'Rockany Construction Chemicals - CHEMICAL 360'
  })

  doc.setFillColor(23, 104, 111)
  doc.rect(0, 0, pageWidth, 40, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('SUPPLIER AUDIT REPORT', 15, 20)
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Supplier: ${supplier.name}`, 15, 30)
  doc.text(`Code: ${supplier.supplierCode || 'PENDING'}`, 15, 35)
  
  doc.text(`Date Printed: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, pageWidth - 15, 35, { align: 'right' })

  let y = 50

  doc.setTextColor(23, 104, 111)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('SUPPLIER DETAILS', 15, y)
  
  doc.setFillColor(supplier.status === 'ACTIVE' ? 16 : 100, supplier.status === 'ACTIVE' ? 185 : 116, supplier.status === 'ACTIVE' ? 129 : 141)
  doc.rect(pageWidth - 65, y - 5, 50, 7, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(8)
  doc.text(supplier.status.replace(/_/g, ' '), pageWidth - 40, y, { align: 'center' })

  y += 10

  const supplierInfo = [
    ['Category:', supplier.category || 'N/A', 'Class:', `CLASS ${supplier.class || 'C'}`],
    ['Country:', supplier.country || 'N/A', 'Audit Ref:', supplier.auditReferenceNo || 'N/A'],
    ['Email:', supplier.email || 'N/A', 'Phone:', supplier.phone || 'N/A'],
    ['Added On:', format(new Date(supplier.createdAt), 'dd MMM yyyy'), 'Status Changed:', format(new Date(supplier.updatedAt), 'dd MMM yyyy HH:mm')]
  ]

  autoTable(doc, {
    startY: y,
    head: [],
    body: supplierInfo,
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

  if (auditLogs && auditLogs.length > 0) {
    doc.setTextColor(23, 104, 111)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('AUDIT HISTORY', 15, y)
    
    autoTable(doc, {
      startY: y + 3,
      head: [['Date', 'Action', 'From Status', 'To Status', 'Notes', 'User']],
      body: auditLogs.map((log: any) => [
        format(new Date(log.createdAt), 'dd/MM/yyyy HH:mm'),
        log.action,
        log.fromStatus ? log.fromStatus.replace(/_/g, ' ') : '-',
        log.toStatus ? log.toStatus.replace(/_/g, ' ') : '-',
        log.notes || '-',
        log.userName || '-'
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [23, 104, 111] }
    })
  }

  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' })
    doc.text('Rockany Construction Chemicals - CHEMICAL 360 - Supplier Management', 15, doc.internal.pageSize.getHeight() - 10)
  }

  doc.save(fileName)
}

export const exportGRNPDF = (grn: any, action: 'download' | 'view' = 'download') => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const grnNum = (grn.grnNumber || 'GRN-UNKNOWN').replace(/[\/\\]/g, '-')
  const fileName = `${grnNum}.pdf`

  doc.setProperties({
    title: fileName,
    subject: `Goods Receipt Notice ${grn.grnNumber}`,
    author: 'Rockany Construction Chemicals - CHEMICAL 360',
    creator: 'Rockany Construction Chemicals - CHEMICAL 360'
  })

  doc.setFillColor(23, 104, 111)
  doc.rect(0, 0, pageWidth, 40, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('GOODS RECEIPT NOTICE', 15, 20)
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`GRN N°: ${grn.grnNumber}`, 15, 30)
  doc.text(`Invoice N°: ${grn.invoiceNumber || 'N/A'}`, 15, 35)
  
  doc.text(`Date Received: ${format(new Date(grn.receivedAt), 'dd/MM/yyyy HH:mm')}`, pageWidth - 15, 35, { align: 'right' })

  let y = 50

  doc.setTextColor(23, 104, 111)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('PROCUREMENT REFERENCE', 15, y)
  
  y += 10

  const grnInfo = [
    ['Purchase Order:', grn.purchaseOrder?.poNumber || 'N/A', 'Supplier:', grn.purchaseOrder?.supplier?.name || 'N/A'],
    ['Received By:', grn.receivedBy || 'System Admin', 'Status:', 'VERIFIED & REGISTERED'],
  ]

  autoTable(doc, {
    startY: y,
    head: [],
    body: grnInfo,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 35 },
      1: { fontStyle: 'bold', cellWidth: 60 },
      2: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 30 },
      3: { fontStyle: 'bold' }
    }
  })
  
  y = (doc as any).lastAutoTable.finalY + 10

  doc.setTextColor(23, 104, 111)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('RECEIVED MATERIALS REGISTRY', 15, y)
  
  autoTable(doc, {
    startY: y + 3,
    head: [['Item Description', 'Unit', 'Batch ID', 'PO Qty', 'Received', 'Remaining']],
    body: grn.items.map((item: any) => {
      const purchased = item.poItem?.qty || 0
      const receivedToDate = item.poItem?.receivedQty || 0
      const currentlyReceiving = item.qtyReceived || 0
      const remaining = Math.max(0, purchased - receivedToDate)
      
      return [
        item.poItem?.description || 'Unknown Item',
        item.poItem?.unit || 'PCS',
        item.batchId || '-',
        purchased,
        currentlyReceiving,
        remaining
      ]
    }),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [23, 104, 111] }
  })

  y = (doc as any).lastAutoTable.finalY + 15

  if (grn.notes) {
    doc.setFontSize(9)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(23, 104, 111)
    doc.text('Remarks / Notes:', 15, y)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(50)
    
    // Split text to handle multi-line remarks
    const splitNotes = doc.splitTextToSize(grn.notes, pageWidth - 30)
    doc.text(splitNotes, 15, y + 5)
    
    y += (splitNotes.length * 4) + 10
  }

  doc.setDrawColor(200)
  doc.line(15, y + 20, 75, y + 20)
  doc.line(pageWidth - 75, y + 20, pageWidth - 15, y + 20)
  
  doc.setFontSize(8)
  doc.setTextColor(100)
  doc.text('Store In-Charge Signature', 45, y + 25, { align: 'center' })
  doc.text('Authorized Personnel', pageWidth - 45, y + 25, { align: 'center' })

  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' })
    doc.text('Rockany Construction Chemicals - CHEMICAL 360 - Goods Receive Protocol', 15, doc.internal.pageSize.getHeight() - 10)
  }

  if (action === 'view') {
    window.open(doc.output('bloburl'), '_blank')
  } else {
    doc.save(fileName)
  }
}

export const exportPurchaseOrderPDF = (po: any) => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const poNum = (po.poNumber || 'PO-UNKNOWN').replace(/[\/\\]/g, '-')
  const fileName = `${poNum}_REV${po.revision ?? 0}.pdf`

  doc.setProperties({
    title: fileName,
    subject: `Purchase Order ${po.poNumber}`,
    author: 'Rockany Construction Chemicals - CHEMICAL 360',
    creator: 'Rockany Construction Chemicals - CHEMICAL 360'
  })

  doc.setFillColor(23, 104, 111)
  doc.rect(0, 0, pageWidth, 40, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('PURCHASE ORDER', 15, 20)
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`PO N°: ${po.poNumber}`, 15, 30)
  doc.text(`Rev: ${po.revision ?? 0}`, 15, 35)
  
  doc.text(`Date Issued: ${format(new Date(po.createdAt), 'dd/MM/yyyy')}`, pageWidth - 15, 35, { align: 'right' })

  let y = 50

  doc.setTextColor(23, 104, 111)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('SUPPLIER NODE', 15, y)
  doc.text('DELIVER TO', 110, y)

  y += 6
  doc.setTextColor(50, 50, 50)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text(po.supplierName || po.supplier?.name || 'N/A', 15, y)
  doc.text(po.clientName || po.jobOrder?.quotation?.enquiry?.client?.name || 'RCC STORAGE / MAIN OFFICE', 110, y)

  y += 5
  doc.setFontSize(8)
  doc.setFont('helvetica', 'normal')
  doc.text(po.supplierEmail || po.supplier?.email || '', 15, y)
  doc.text(po.jobOrderId ? `Job Ref: JO-${po.jobOrderId.slice(0, 8).toUpperCase()}` : 'STOCK REPLENISHMENT', 110, y)

  y += 15

  autoTable(doc, {
    startY: y,
    head: [['Description', 'Unit', 'Qty', 'Unit Cost', 'Total']],
    body: po.items.map((item: any) => [
      item.description,
      item.unit,
      item.qty,
      `AED ${item.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}`,
      `AED ${item.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [23, 104, 111] },
    columnStyles: {
      0: { cellWidth: 80 },
      3: { halign: 'right' },
      4: { halign: 'right' }
    }
  })

  y = (doc as any).lastAutoTable.finalY + 10

  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(23, 104, 111)
  doc.text('TOTAL AUTHORIZED VALUE:', pageWidth - 80, y, { align: 'right' })
  doc.setTextColor(0, 0, 0)
  doc.text(`AED ${po.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, pageWidth - 15, y, { align: 'right' })

  y += 20

  // TERMS AND CONDITIONS
  const isValidTerm = (t: any) => t && String(t).trim() !== "0" && String(t).trim() !== "" && String(t).trim().toLowerCase() !== "null";

  doc.setTextColor(0, 0, 0)
  doc.setFontSize(10)
  doc.setFont('helvetica', 'bold')
  doc.text('TERMS AND CONDITIONS', pageWidth / 2, y, { align: 'center' })
  y += 10

  doc.setFontSize(9)
  const renderBullet = (label: string, text: string, cy: number) => {
    doc.setDrawColor(0, 0, 0)
    doc.setLineWidth(0.3)
    doc.circle(16, cy - 1, 0.8, 'S')
    doc.setFont('helvetica', 'bold')
    doc.text(label, 20, cy)
    const labelWidth = doc.getTextWidth(label)
    doc.setFont('helvetica', 'normal')
    const textLines = doc.splitTextToSize(text, pageWidth - 25 - labelWidth)
    doc.text(textLines, 20 + labelWidth + 1, cy)
    return cy + (textLines.length * 5) + 1
  }

  if (isValidTerm(po.paymentTerms)) {
    y = renderBullet('Payment Terms:', po.paymentTerms, y)
  }

  if (isValidTerm(po.deliveryTerms)) {
    y = renderBullet('Delivery Terms:', po.deliveryTerms, y)
  }

  if (isValidTerm(po.leadTime)) {
    y = renderBullet('Lead Time:', po.leadTime, y)
  }

  // Remarks section (always rendered)
  doc.setDrawColor(0, 0, 0)
  doc.setLineWidth(0.3)
  doc.circle(16, y - 1, 0.8, 'S')
  doc.setFont('helvetica', 'bold')
  doc.text('Remarks:', 20, y)
  y += 5
  
  const boxStartY = y
  doc.setFont('helvetica', 'normal')
  
  const remarksText = (po.generalRemarks && po.generalRemarks !== "0") ? po.generalRemarks : ""
  const remarkLines = remarksText.split('\n')
  let currentBoxY = boxStartY + 5
  
  for (const line of remarkLines) {
    if (line.trim() === '') {
      currentBoxY += 2
      continue
    }
    const splitLine = doc.splitTextToSize(line, pageWidth - 40)
    doc.text(splitLine, 20, currentBoxY)
    currentBoxY += (splitLine.length * 5)
  }
  
  const finalBoxHeight = Math.max(15, currentBoxY - boxStartY)
  doc.rect(15, boxStartY, pageWidth - 30, finalBoxHeight, 'S')
  y = boxStartY + finalBoxHeight + 5

  const signWidth = 60
  const signHeight = 25

  if (po.authorizedBySignature) {
    try {
      doc.addImage(po.authorizedBySignature, 'PNG', 15, y, signWidth, signHeight)
    } catch (e) {
      console.warn('Failed to add authorizedBySignature to PDF', e)
    }
  }
  doc.setFontSize(8)
  doc.setFont('helvetica', 'bold')
  doc.text(po.authorizedBy || 'Procurement Officer', 15 + (signWidth / 2), y + signHeight + 5, { align: 'center' })
  doc.setFont('helvetica', 'normal')
  doc.text('PROCUREMENT AUTHORIZATION', 15 + (signWidth / 2), y + signHeight + 10, { align: 'center' })

  if (po.controlStatus === 'APPROVED' || po.approvedBySignature) {
    const startX = pageWidth - signWidth - 15
    if (po.approvedBySignature) {
      try {
        doc.addImage(po.approvedBySignature, 'PNG', startX, y, signWidth, signHeight)
      } catch (e) {
        console.warn('Failed to add approvedBySignature to PDF', e)
      }
    }
    doc.setFont('helvetica', 'bold')
    doc.text(po.approvedBy || 'Management', startX + (signWidth / 2), y + signHeight + 5, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.text('STRATEGIC MANAGEMENT APPROVAL', startX + (signWidth / 2), y + signHeight + 10, { align: 'center' })
  }

  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' })
    doc.text('Rockany Construction Chemicals - CHEMICAL 360 - Integrated Acquisition Protocol', 15, doc.internal.pageSize.getHeight() - 10)
  }

  doc.save(fileName)
}

export const exportMINPDF = (min: any, action: 'download' | 'view' = 'download') => {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const minNum = (min.minNumber || 'MIN-UNKNOWN').replace(/[\/\\]/g, '-')
  const fileName = `${minNum}.pdf`

  doc.setProperties({
    title: fileName,
    subject: `Material Issue Notice ${min.minNumber}`,
    author: 'Rockany Construction Chemicals - CHEMICAL 360',
    creator: 'Rockany Construction Chemicals - CHEMICAL 360'
  })

  doc.setFillColor(225, 29, 72)
  doc.rect(0, 0, pageWidth, 40, 'F')
  
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(22)
  doc.setFont('helvetica', 'bold')
  doc.text('MATERIAL ISSUE NOTICE', 15, 20)
  
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`MIN N°: ${min.minNumber}`, 15, 30)
  doc.text(`Reference: ${min.linkType}: ${min.linkId || 'STOCK'}`, 15, 35)
  
  doc.text(`Date Issued: ${format(new Date(min.date), 'dd/MM/yyyy HH:mm')}`, pageWidth - 15, 35, { align: 'right' })

  let y = 50

  doc.setTextColor(225, 29, 72)
  doc.setFontSize(12)
  doc.setFont('helvetica', 'bold')
  doc.text('RELEASE AUTHORIZATION', 15, y)
  
  y += 10

  const minInfo = [
    ['Requested By:', min.requestedBy || 'N/A', 'Issued By:', min.issuedBy || 'System Admin'],
    ['Status:', 'APPROVED & ISSUED', 'Remarks:', min.remarks || 'No remarks'],
  ]

  autoTable(doc, {
    startY: y,
    head: [],
    body: minInfo,
    theme: 'plain',
    styles: { fontSize: 9, cellPadding: 2 },
    columnStyles: {
      0: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 35 },
      1: { fontStyle: 'bold', cellWidth: 60 },
      2: { fontStyle: 'bold', textColor: [100, 100, 100], cellWidth: 30 },
      3: { fontStyle: 'bold' }
    }
  })
  
  y = (doc as any).lastAutoTable.finalY + 10

  doc.setTextColor(225, 29, 72)
  doc.setFontSize(11)
  doc.setFont('helvetica', 'bold')
  doc.text('ISSUED MATERIALS REGISTRY', 15, y)
  
  autoTable(doc, {
    startY: y + 3,
    head: [['Item Code', 'Description', 'Batch', 'Qty Issued']],
    body: min.items.map((item: any) => [
      item.item?.itemCode || 'N/A',
      item.item?.description || 'Unknown Item',
      item.batchNumber || '-',
      item.qty
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [225, 29, 72] }
  })

  y = (doc as any).lastAutoTable.finalY + 15

  doc.setDrawColor(200)
  doc.line(15, y + 20, 75, y + 20)
  doc.line(pageWidth - 75, y + 20, pageWidth - 15, y + 20)
  
  doc.setFontSize(8)
  doc.setTextColor(100)
  doc.text('Recipient Signature', 45, y + 25, { align: 'center' })
  doc.text('Authorized Issuer', pageWidth - 45, y + 25, { align: 'center' })

  const pageCount = (doc as any).internal.getNumberOfPages()
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i)
    doc.setFontSize(8)
    doc.setTextColor(150)
    doc.text(`Page ${i} of ${pageCount}`, pageWidth / 2, doc.internal.pageSize.getHeight() - 10, { align: 'center' })
    doc.text('Rockany Construction Chemicals - CHEMICAL 360 - Material Release Protocol', 15, doc.internal.pageSize.getHeight() - 10)
  }

  if (action === 'view') {
    window.open(doc.output('bloburl'), '_blank')
  } else {
    doc.save(fileName)
  }
}
