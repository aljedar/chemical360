export const ITEM_HIERARCHY = {
  MAT: {
    label: 'Material',
    categories: {
      'Raw Material': ['Sheet', 'Round Bar', 'Square Hollow Section', 'Rectangle Hollow Section', 'Circular Hollow Section (Pipe)', 'Flat Bars', 'Equal Angle Profile', 'UPN Channel', 'IPE Channel', 'HEA Beam', 'HEB Beam'],
      'Filler Metal': ['MIG Spool', 'TIG Rod', 'Electrode'],
      'Fasteners': ['Bolt', 'Nut', 'Screws', 'Washer'],
      'Coating': ['Primer', 'Paint', 'Abrasive', 'Additive']
    }
  },
  MAP: {
    label: 'Manufactured Product',
    categories: {
      'Commercial Product': ['Product'],
      'Internal Product': ['Product']
    }
  },
  PSI: {
    label: 'Purchased Standard Item',
    categories: {
      'Mechanical': ['Motor', 'Gearbox', 'Bearing', 'Coupling', 'Pump', 'Valve', 'Cylinder', 'Shaft'],
      'Electrical': ['Sensor', 'Switch', 'Relay', 'Contactor', 'Control Unit'],
      'Hydraulic': ['Valve', 'Cylinder'],
      'Pneumatic': ['Cylinder', 'Valve'],
      'General': ['Structural Component', 'Standard Accessory']
    }
  },
  CON: {
    label: 'Consumable',
    categories: {
      'Welding Consumable': ['Electrode', 'Accessory', 'Shielding Gas', 'Auxiliary'],
      'Chemical': ['General'],
      'Protective Personnel Equipment': ['Head', 'Eye', 'Respiratory', 'Body', 'Hand', 'Foot', 'Other'],
      'Workshop Consumable': ['Machine Accessory', 'Chemical', 'General']
    }
  },
  SRV: {
    label: 'Service',
    categories: {
      'Commercial': ['Machining & Fabrication', 'Surface Treatment', 'Inspection & Testing', 'Transport & Logistics', 'Calibration & Certification', 'Maintenance & Repair', 'Welding', 'Engineering & Design', 'General Services'],
      'Purchasable': ['Machining & Fabrication', 'Surface Treatment', 'Inspection & Testing', 'Transport & Logistics', 'Calibration & Certification', 'Maintenance & Repair', 'Welding', 'Engineering & Design', 'General Services']
    }
  },
  EQP: {
    label: 'Equipment',
    categories: {
      'Machinery': ['General'],
      'Lifting & Handling': ['General'],
      'Power Utilities': ['General'],
      'Quality & Inspection Tools': ['General'],
      'Facility & Infrastructure': ['General'],
      'Vehicles': ['General']
    }
  }
}

export const UNITS = ['PCS', 'KG', 'TON', 'SET', 'L', 'ML', 'M3', 'M', 'G', 'ROLL', 'PACK', 'HOUR', 'DAY', 'DAYS', 'WEEK', 'MONTH', 'YEAR', 'JOB', 'ITEM', 'LOT', 'M2', 'LS', 'CONTRACT', 'KM', 'TRIP', 'LOAD']

export const GRADES = {
  MAT: ['S235JR', 'S355JR', 'S275JR', 'AISI 304', 'AISI 316', 'Aluminum 6061', 'Aluminum 5083'],
  COATING_PRM_PNT: ['Epoxy', 'Polyurethane', 'Zinc Rich Epoxy', 'Acrylic', 'Alkyd'],
  COATING_ABR: ['Garnet', 'Steel Grit', 'Steel Shot', 'Copper Slag', 'Silica Sand'],
  COATING_ADD: ['Thinners', 'Reactive Component', 'Auxiliary']
}
