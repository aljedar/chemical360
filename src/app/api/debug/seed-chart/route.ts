import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const mainCategoriesList = [
      { accountNumber: "1101", name: "FURNITURE & FIXTURES", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1104", name: "MACHINERY & EQUIPMENT", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1105", name: "MOTOR VEHICLES", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1110", name: "OFFICE EQUIPMENTS", type: "ASSET", subType: "FIXED_ASSET", isControlAccount: true },
      { accountNumber: "1201", name: "CASH", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1202", name: "BANK", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1203", name: "PDC RECEIVED", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1205", name: "DEBTORS", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1207", name: "ADVANCES & OTHER RECEIVABLE", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1215", name: "LABOUR GUARANTEE", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1228", name: "PREPAID EXPENSES", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1229", name: "PREPAID INTEREST", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1230", name: "PREPAID INSURANCE", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1231", name: "PREPAID RENT", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      { accountNumber: "1250", name: "INVENTORY", type: "ASSET", subType: "CURRENT_ASSET", isControlAccount: true },
      
      { accountNumber: "2103", name: "PDC ISSUED", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2110", name: "CAR LOAN", type: "LIABILITY", subType: "LONG_TERM_LIABILITY", isControlAccount: true },
      { accountNumber: "2201", name: "ACCUMULATED DEP'N", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2203", name: "ACCUMULATED DEP'N - EQUIP& FUR", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2204", name: "RENT PAYABLE", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2205", name: "CREDITORS", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2305", name: "PROVISION FOR EXPENSES", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2909", name: "VAT ACCOUNT", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      { accountNumber: "2910", name: "CORPORATE TAX ACCOUNT", type: "LIABILITY", subType: "CURRENT_LIABILITY", isControlAccount: true },
      
      { accountNumber: "3101", name: "CAPITAL", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      { accountNumber: "3102", name: "OWNERS EQUITY ACCOUNT", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      { accountNumber: "3901", name: "RETAINED EARNINGS", type: "EQUITY", subType: "EQUITY", isControlAccount: true },
      
      { accountNumber: "4101", name: "SALES", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      { accountNumber: "4102", name: "SALES RETURN & DISCOUNT", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      { accountNumber: "4103", name: "SALES RETURN", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      { accountNumber: "4301", name: "OTHER INCOME", type: "REVENUE", subType: "REVENUE", isControlAccount: true },
      
      { accountNumber: "5101", name: "COST OF SALES", type: "EXPENSE", subType: "COST_OF_SALES", isControlAccount: true },
      { accountNumber: "5301", name: "OTHER COST SALES", type: "EXPENSE", subType: "COST_OF_SALES", isControlAccount: true },
      
      { accountNumber: "6101", name: "GENERAL EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6104", name: "DEPRECIATION EXPENSE", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6105", name: "INSURANCE EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6106", name: "PETROL EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6107", name: "SALARY & WAGES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6109", name: "DEPRECIATION EXPENSE - FUR & FIX", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6110", name: "MARKETING & DISTRIBUTION EXP", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6111", name: "CAR MAINTENANCE", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6112", name: "ALLOWANCE FOR DOUBTFUL ACCOUNT", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6113", name: "RENT EXPENSES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6114", name: "BANK CHARGES", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
      { accountNumber: "6120", name: "FINANCE COST", type: "EXPENSE", subType: "OPERATING_EXPENSE", isControlAccount: true },
    ];

    for (const acc of mainCategoriesList) {
      const existing = await prisma.ledgerAccount.findUnique({ where: { accountNumber: acc.accountNumber } });
      if (!existing) {
        await prisma.ledgerAccount.create({ data: { ...acc, isActive: true } });
      } else {
        await prisma.ledgerAccount.update({
          where: { accountNumber: acc.accountNumber },
          data: { isControlAccount: true, type: acc.type, subType: acc.subType }
        });
      }
    }

    return NextResponse.json({ success: true, message: "Chart of Accounts main categories seeded successfully!" });
  } catch (error: any) {
    console.error(error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
