/**
 * scripts/seed-coa.ts
 * -------------------
 * Seeds the official JSF Chart of Accounts.
 * Safe to re-run: uses upsert throughout.
 *
 * Run:  npx ts-node scripts/seed-coa.ts
 */

import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ─── Types ────────────────────────────────────────────────────────────────────

interface ParentDef {
  code:    string;
  name:    string;
  type:    string;
  subType: string;
}

interface ChildDef {
  code:       string;
  name:       string;
  parentCode: string;
}

// ─── Master Data ──────────────────────────────────────────────────────────────

const PARENTS: ParentDef[] = [
  // ── FIXED ASSETS ──────────────────────────────────────────────────────────
  { code: '1101', name: 'FURNITURE & FIXTURES',           type: 'ASSET',     subType: 'FIXED_ASSET'           },
  { code: '1104', name: 'MACHINERY & EQUIPMENT',          type: 'ASSET',     subType: 'FIXED_ASSET'           },
  { code: '1105', name: 'MOTOR VEHICLES',                 type: 'ASSET',     subType: 'FIXED_ASSET'           },
  { code: '1110', name: 'OFFICE EQUIPMENTS',              type: 'ASSET',     subType: 'FIXED_ASSET'           },
  // ── CURRENT ASSETS ────────────────────────────────────────────────────────
  { code: '1201', name: 'CASH',                           type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1202', name: 'BANK',                           type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1203', name: 'PDC RECEIVED',                   type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1205', name: 'DEBTORS (Accounts Receivable)',  type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1207', name: 'ADVANCES & OTHER RECEIVABLE',    type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1208', name: 'VAT RECEIVABLE (INPUT VAT)',     type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1215', name: 'LABOUR GUARANTEE',               type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1228', name: 'PREPAID EXPENSES',               type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1229', name: 'PREPAID INTEREST',               type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1230', name: 'PREPAID INSURANCE',              type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1231', name: 'PREPAID RENT',                   type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  { code: '1250', name: 'INVENTORY',                      type: 'ASSET',     subType: 'CURRENT_ASSET'         },
  // ── CURRENT LIABILITIES ───────────────────────────────────────────────────
  { code: '2103', name: 'PDC ISSUED',                     type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2110', name: 'CAR LOAN',                       type: 'LIABILITY', subType: 'LONG_TERM_LIABILITY'   },
  { code: '2201', name: 'ACCUMULATED DEPRECIATION',       type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2203', name: 'ACCUMULATED DEP - EQUIP & FUR',  type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2204', name: 'RENT PAYABLE',                   type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2205', name: 'CREDITORS (Accounts Payable)',   type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2305', name: 'PROVISION FOR EXPENSES',         type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2909', name: 'VAT ACCOUNT (VAT Payable)',      type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  { code: '2910', name: 'CORPORATE TAX ACCOUNT',          type: 'LIABILITY', subType: 'CURRENT_LIABILITY'     },
  // ── EQUITY ────────────────────────────────────────────────────────────────
  { code: '3101', name: 'CAPITAL',                        type: 'EQUITY',    subType: 'EQUITY'                },
  { code: '3102', name: 'OWNERS EQUITY ACCOUNT',          type: 'EQUITY',    subType: 'EQUITY'                },
  { code: '3901', name: 'RETAINED EARNINGS',              type: 'EQUITY',    subType: 'EQUITY'                },
  // ── REVENUE ───────────────────────────────────────────────────────────────
  { code: '4101', name: 'SALES',                          type: 'REVENUE',   subType: 'OPERATING_REVENUE'     },
  { code: '4102', name: 'SALES RETURN & DISCOUNT',        type: 'REVENUE',   subType: 'OPERATING_REVENUE'     },
  { code: '4103', name: 'SALES CREDIT NOTE',              type: 'REVENUE',   subType: 'OPERATING_REVENUE'     },
  { code: '4301', name: 'OTHER INCOME',                   type: 'REVENUE',   subType: 'NON_OPERATING_REVENUE' },
  // ── COST OF SALES ─────────────────────────────────────────────────────────
  { code: '5101', name: 'COST OF SALES',                  type: 'EXPENSE',   subType: 'COGS'                  },
  { code: '5301', name: 'OTHER COST SALES',               type: 'EXPENSE',   subType: 'COGS'                  },
  // ── OPERATING EXPENSES ────────────────────────────────────────────────────
  { code: '6101', name: 'GENERAL EXPENSES',               type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6104', name: 'DEPRECIATION EXPENSE',           type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6105', name: 'INSURANCE EXPENSES',             type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6106', name: 'PETROL EXPENSES',                type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6107', name: 'SALARY & WAGES',                 type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6109', name: 'DEPRECIATION EXPENSE - FUR FIX', type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6110', name: 'MARKETING & DISTRIBUTION EXP',   type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6111', name: 'CAR MAINTENANCE',                type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6112', name: 'ALLOWANCE FOR DOUBTFUL ACCOUNT', type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6113', name: 'RENT EXPENSES',                  type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6114', name: 'BANK CHARGES',                   type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
  { code: '6120', name: 'FINANCE COST',                   type: 'EXPENSE',   subType: 'OPERATING_EXPENSE'     },
];

const CHILDREN: ChildDef[] = [
  // ── 1101 FURNITURE & FIXTURES ─────────────────────────────────────────────
  { code: '11010004', name: 'OFFICE FURNITURES & FIXTURES',             parentCode: '1101' },
  // ── 1104 MACHINERY & EQUIPMENT ───────────────────────────────────────────
  { code: '11040001', name: 'MACHINERIES & EQUIPMENT',                  parentCode: '1104' },
  // ── 1105 MOTOR VEHICLES ───────────────────────────────────────────────────
  { code: '11050001', name: 'TOYOTA COROLLA 51439',                     parentCode: '1105' },
  // ── 1110 OFFICE EQUIPMENTS ────────────────────────────────────────────────
  { code: '11100005', name: 'OFFICE EQUIPMENT & TOOLS',                 parentCode: '1110' },
  // ── 1201 CASH ─────────────────────────────────────────────────────────────
  { code: '12010004', name: 'Cash on hand',                             parentCode: '1201' },
  // ── 1202 BANK ─────────────────────────────────────────────────────────────
  { code: '12020001', name: 'RAK Bank',                                 parentCode: '1202' },
  // ── 1203 PDC RECEIVED ─────────────────────────────────────────────────────
  { code: '12030001', name: 'PDC RECEIVED',                             parentCode: '1203' },
  // ── 1205 DEBTORS ──────────────────────────────────────────────────────────
  { code: '12050001', name: 'EMILE MOUCHANTEF',                         parentCode: '1205' },
  // ── 1207 ADVANCES & OTHER RECEIVABLE ─────────────────────────────────────
  { code: '12070001', name: 'CASH ADVANCE - RANIE',                     parentCode: '1207' },
  // ── 1208 VAT RECEIVABLE (INPUT VAT) ───────────────────────────────────────
  { code: '12080001', name: 'VAT INPUT',                                parentCode: '1208' },
  // ── 1215 LABOUR GUARANTEE ─────────────────────────────────────────────────
  { code: '12150001', name: 'LABOUR GUARANTEE (BANK)',                   parentCode: '1215' },
  // ── 1228 PREPAID EXPENSES ─────────────────────────────────────────────────
  { code: '12280006', name: 'PREPAID EXP - Trade License Fee',          parentCode: '1228' },
  // ── 1229 PREPAID INTEREST ─────────────────────────────────────────────────
  { code: '12290003', name: 'PREPAID INTEREST - MERCEDES 2026',         parentCode: '1229' },
  // ── 1230 PREPAID INSURANCE ────────────────────────────────────────────────
  { code: '12300001', name: 'PREPAID INSURANCE - Mitsubishi Canter',    parentCode: '1230' },
  // ── 1231 PREPAID RENT ─────────────────────────────────────────────────────
  { code: '12310001', name: 'PREPAID RENT - W3 OFFICE & SHOWROOM',      parentCode: '1231' },
  // ── 1250 INVENTORY ────────────────────────────────────────────────────────
  { code: '12500001', name: 'INVENTORY',                                parentCode: '1250' },
  { code: '12500002', name: 'LABELS',                                   parentCode: '1250' },
  { code: '12500003', name: 'CANS',                                     parentCode: '1250' },
  { code: '12500004', name: 'RAW MATERIALS - CHEMICALS',                parentCode: '1250' },
  { code: '12500005', name: 'FINISHED GOODS - CHEMICALS',               parentCode: '1250' },
  // ── 2103 PDC ISSUED ───────────────────────────────────────────────────────
  { code: '21030001', name: 'PDC ISSUED',                               parentCode: '2103' },
  // ── 2110 CAR LOAN ─────────────────────────────────────────────────────────
  { code: '21100003', name: 'CAR LOAN - PICK UP 1',                     parentCode: '2110' },
  // ── 2201 ACCUMULATED DEPRECIATION ────────────────────────────────────────
  { code: '22010001', name: 'Cumulative Amortization - LAND IN UAQ',    parentCode: '2201' },
  // ── 2203 ACCUMULATED DEP - EQUIP & FUR ───────────────────────────────────
  { code: '22030001', name: 'ACCUMULATED Depreciation - Fur & Fixtures',parentCode: '2203' },
  // ── 2204 RENT PAYABLE ─────────────────────────────────────────────────────
  { code: '22040001', name: 'Crown Real Estate UAQ',                    parentCode: '2204' },
  // ── 2205 CREDITORS ────────────────────────────────────────────────────────
  { code: '22050001', name: 'Al Rasafa Bld. Materials Cr',              parentCode: '2205' },
  // ── 2305 PROVISION FOR EXPENSES ───────────────────────────────────────────
  { code: '23050001', name: 'Provision for Expenses',                   parentCode: '2305' },
  // ── 2909 VAT ACCOUNT ──────────────────────────────────────────────────────
  { code: '29090001', name: 'VAT SALES',                                parentCode: '2909' },
  // ── 2910 CORPORATE TAX ────────────────────────────────────────────────────
  { code: '29100001', name: 'Corporate Tax Account Cr',                 parentCode: '2910' },
  // ── 3101 CAPITAL ──────────────────────────────────────────────────────────
  { code: '31010001', name: 'CAPITAL - Elias Constantine',              parentCode: '3101' },
  { code: '31010003', name: 'CAPITAL - Raphael Constantine',            parentCode: '3101' },
  // ── 3102 OWNERS EQUITY ────────────────────────────────────────────────────
  { code: '31020001', name: 'Owners Equity',                            parentCode: '3102' },
  // ── 3901 RETAINED EARNINGS ────────────────────────────────────────────────
  { code: '39010001', name: 'RETAINED EARNINGS',                        parentCode: '3901' },
  // ── 4101 SALES ────────────────────────────────────────────────────────────
  { code: '41010001', name: 'SALES CREDIT',                             parentCode: '4101' },
  // ── 4102 SALES RETURN & DISCOUNT ─────────────────────────────────────────
  { code: '41020001', name: 'SALES RETURN',                             parentCode: '4102' },
  { code: '41020002', name: 'SALES DISCOUNT',                           parentCode: '4102' },
  // ── 4103 SALES CREDIT NOTE ────────────────────────────────────────────────
  { code: '41030001', name: 'SALES CREDIT NOTE',                        parentCode: '4103' },
  // ── 4301 OTHER INCOME ─────────────────────────────────────────────────────
  { code: '43010001', name: 'GAIN LOSS on Disposal of Assets',          parentCode: '4301' },
  // ── 5101 COST OF SALES ────────────────────────────────────────────────────
  { code: '51010001', name: 'COST OF SALES',                            parentCode: '5101' },
  // ── 5301 OTHER COST SALES ─────────────────────────────────────────────────
  { code: '53010001', name: 'FREIGHT COST',                             parentCode: '5301' },
  // ── 6101 GENERAL EXPENSES ─────────────────────────────────────────────────
  { code: '61010001', name: 'TRAVELLING EXPENSE',                       parentCode: '6101' },
  // ── 6104 DEPRECIATION EXPENSE ─────────────────────────────────────────────
  { code: '61040021', name: 'DEPRECIATION EXP - YARIS 2019',            parentCode: '6104' },
  // ── 6105 INSURANCE EXPENSES ───────────────────────────────────────────────
  { code: '61050001', name: 'INSURANCE EXP',                            parentCode: '6105' },
  // ── 6106 PETROL EXPENSES ──────────────────────────────────────────────────
  { code: '61060012', name: 'PETROL EXPENSES',                          parentCode: '6106' },
  // ── 6107 SALARY & WAGES ───────────────────────────────────────────────────
  { code: '61070001', name: 'SANJAYAN KUNATHYL',                        parentCode: '6107' },
  // ── 6109 DEPRECIATION EXPENSE - FUR FIX ──────────────────────────────────
  { code: '61090001', name: 'DEPRECIATION EXP - FUR & FIX',             parentCode: '6109' },
  // ── 6110 MARKETING & DISTRIBUTION EXP ────────────────────────────────────
  { code: '61100001', name: 'SALES COMMISSION EXPENSE',                 parentCode: '6110' },
  // ── 6111 CAR MAINTENANCE ──────────────────────────────────────────────────
  { code: '61110001', name: 'RUNNING COST - PICK UP 2026',              parentCode: '6111' },
  // ── 6112 ALLOWANCE FOR DOUBTFUL ACCOUNT ──────────────────────────────────
  { code: '61120001', name: 'Allowance for Doubtful Accounts',          parentCode: '6112' },
  // ── 6113 RENT EXPENSES ────────────────────────────────────────────────────
  { code: '61130001', name: 'RENT EXPENSE W9',                          parentCode: '6113' },
  // ── 6114 BANK CHARGES ─────────────────────────────────────────────────────
  { code: '61140001', name: 'BANK CHARGE IB',                           parentCode: '6114' },
  // ── 6120 FINANCE COST ─────────────────────────────────────────────────────
  { code: '61200001', name: 'Bank Charge ADIB',                         parentCode: '6120' },
];

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n══════════════════════════════════════════════════════');
  console.log('  JSF Chart of Accounts — Seed Script');
  console.log('══════════════════════════════════════════════════════\n');

  // ── Phase 1: Upsert parent (main-category) accounts ───────────────────────
  console.log(`▶  Phase 1: Upserting ${PARENTS.length} parent accounts…`);
  const parentIdMap = new Map<string, string>(); // code → db id

  for (const p of PARENTS) {
    const record = await prisma.ledgerAccount.upsert({
      where:  { accountNumber: p.code },
      update: { name: p.name, type: p.type, subType: p.subType, isControlAccount: true, isActive: true },
      create: { accountNumber: p.code, name: p.name, type: p.type, subType: p.subType, isControlAccount: true, isActive: true, parentId: null },
    });
    parentIdMap.set(p.code, record.id);
    console.log(`   ✔  ${p.code}  ${p.name}`);
  }

  // ── Phase 2: Upsert child (sub-ledger) accounts ───────────────────────────
  console.log(`\n▶  Phase 2: Upserting ${CHILDREN.length} child accounts…`);

  for (const c of CHILDREN) {
    const parentId = parentIdMap.get(c.parentCode);
    if (!parentId) {
      console.error(`   ✘  SKIP ${c.code} — parent ${c.parentCode} not found!`);
      continue;
    }

    // Inherit type & subType from parent
    const parent = PARENTS.find(p => p.code === c.parentCode)!;

    await prisma.ledgerAccount.upsert({
      where:  { accountNumber: c.code },
      update: { name: c.name, type: parent.type, subType: parent.subType, parentId, isControlAccount: false, isActive: true },
      create: { accountNumber: c.code, name: c.name, type: parent.type, subType: parent.subType, parentId, isControlAccount: false, isActive: true },
    });
    console.log(`   ✔  ${c.code}  ${c.name}  (→ ${c.parentCode})`);
  }

  console.log('\n══════════════════════════════════════════════════════');
  console.log(`  Done! ${PARENTS.length} parents + ${CHILDREN.length} children seeded.`);
  console.log('══════════════════════════════════════════════════════\n');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
