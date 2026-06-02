import { prisma } from "@/lib/prisma"

export type ItemFamily = 'MAT' | 'MAP' | 'PSI' | 'CON' | 'SRV' | 'EQP'

export const CASE_CODES = {
  MATERIAL: 'MAT',
  MANUFACTURED: 'MAP',
  STANDARD_ITEM: 'PSI',
  CONSUMABLE: 'CON',
  SERVICE: 'SRV',
  EQUIPMENT: 'EQP',
}

export const CATEGORY_CODES: Record<string, string> = {
  // MAT
  'RAW MATERIAL': 'RM',
  'FILLER METAL': 'FM',
  'FASTENERS': 'FT',
  'COATING': 'CT',
  // MAP
  'COMMERCIAL PRODUCT': 'CPR',
  'INTERNAL PRODUCT': 'INT',
  // PSI
  'MECHANICAL': 'MEC',
  'ELECTRICAL': 'ELEC',
  'HYDRAULIC': 'HYD',
  'PNEUMATIC': 'PNE',
  'GENERAL': 'GEN',
  // CON
  'WELDING CONSUMABLE': 'WLD',
  'CHEMICAL': 'CHM',
  'PPE': 'PPE',
  'WORKSHOP CONSUMABLE': 'WRK',
  // SRV
  'COMMERCIAL': 'COM',
  'PURCHASABLE': 'PRC',
  // EQP
  'MACHINERY': 'MCHN',
  'LIFTING & HANDLING': 'LFT',
  'POWER UTILITIES': 'UTL',
  'QUALITY & INSPECTION': 'QLT',
  'FACILITY & INFRASTRUCTURE': 'FAC',
  'VEHICLES': 'VEH',
}

export const TYPE_CODES: Record<string, string> = {
  // RM
  'Sheet': 'SHT',
  'Round Bar': 'RNB',
  'Square Hollow Section': 'SHS',
  'Rectangle Hollow Section': 'RHS',
  'Circular Hollow Section (Pipe)': 'CHS',
  'Flat Bars': 'FTB',
  'Equal Angle Profile': 'AGL',
  'UPN Channel': 'UPN',
  // FM
  'MIG Spool': 'MIG',
  'TIG Rod': 'TIG',
  'Electrode': 'EEA',
  // FT
  'Bolt': 'BLT',
  'Nut': 'NUT',
  'Screws': 'SCW',
  'Washer': 'WSH',
  // CT
  'Primer': 'PRM',
  'Paint': 'PNT',
  'Abrasive': 'ABR',
  'Additive': 'ADD',
  // SRV
  'Machining & Fabrication': 'FAB',
  'Surface Treatment': 'COAT',
  'Inspection & Testing': 'INS',
  'Welding': 'WLD',
  // CON
  'Head': 'HEAD',
  'Machine Accessory': 'MCHN',
}

export const GRADE_CODES: Record<string, string> = {
  'Epoxy': 'EPO',
  'Polyurethane': 'POL',
  'Zinc Rich Epoxy': 'ZRE',
  'Acrylic': 'ACR',
  'Alkyd': 'ALK',
  'Garnet': 'GRN',
  'Steel Grit': 'STG',
  'Steel Shot': 'STS',
  'Copper Slag': 'COP',
  'Silica Sand': 'SSD',
  'Thinners': 'THN',
  'Reactive Component': 'REA',
  'Auxiliary': 'AUX',
}

export async function generateItemCode(data: {
  family: ItemFamily
  category: string
  type?: string
  grade?: string
  thickness?: string
  drawingNo?: string
}) {
  const familyCode = data.family
  const catCode = CATEGORY_CODES[data.category.toUpperCase()] || data.category.substring(0, 3).toUpperCase()
  const typeCode = data.type ? (TYPE_CODES[data.type] || data.type.substring(0, 3).toUpperCase()) : ''
  
  if (familyCode === 'MAP') {
    // [FAMILY] – [CATEGORY] – [DRAWING NUMBER]
    return `MAP-${catCode}-${data.drawingNo || '0000'}`
  }

  // Find next sequential number
  let where: any = {
    family: data.family,
    category: data.category,
  }

  if (familyCode === 'MAT') {
    // Per Type, Grade and Thickness
    where = {
      ...where,
      type: data.type,
      grade: data.grade,
      thickness: data.thickness,
    }
  } else if (['PSI', 'CON', 'SRV'].includes(familyCode)) {
    // Per Category and Type
    where = {
      ...where,
      type: data.type,
    }
  } else if (familyCode === 'EQP') {
    // Per Category
  }

  const lastItem = await prisma.itemMaster.findFirst({
    where,
    orderBy: { sequentialNumber: 'desc' },
  })

  const nextSeq = (lastItem?.sequentialNumber || 0) + 1
  const seqStr = nextSeq.toString().padStart(3, '0')

  switch (familyCode) {
    case 'MAT':
      // [FAMILY] – [CATEGORY] – [TYPE] – [GRADE] – [THICKNESS] – [SEQ]
      // Note: for CT it's slightly different in image but we can generalize or branch
      if (catCode === 'CT') {
        const gradeCode = data.grade ? (GRADE_CODES[data.grade] || data.grade.toUpperCase()) : 'NA'
        return `MAT-CT-${typeCode}-${gradeCode}-${seqStr}`
      }
      return `MAT-${catCode}-${typeCode}-${data.grade?.toUpperCase() || 'NA'}-${data.thickness || 'NA'}-${seqStr}`
    
    case 'PSI':
    case 'CON':
    case 'SRV':
      // [FAMILY] – [CATEGORY] – [TYPE] – [SEQ]
      return `${familyCode}-${catCode}-${typeCode}-${seqStr}`
    
    case 'EQP':
      // [FAMILY] – [CATEGORY] – [SEQ]
      return `EQP-${catCode}-${seqStr}`
    
    default:
      return `${familyCode}-GEN-${seqStr}`
  }
}

export async function getNextSequentialNumber(where: any) {
  const lastItem = await prisma.itemMaster.findFirst({
    where,
    orderBy: { sequentialNumber: 'desc' },
    select: { sequentialNumber: true }
  })
  return (lastItem?.sequentialNumber || 0) + 1
}
