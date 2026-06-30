import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

const accounts = [
  { accountNumber: "1100", name: "OFFICE FURNITURES & FIXTURES", type: "ASSET", subType: "FURNITURE & FIXTURES" },
  { accountNumber: "1200", name: "IB-FIXED DEPOSIT", type: "ASSET", subType: "INVESTMENTS" },
  { accountNumber: "1300", name: "MACHINERIES & EQUIPMENT", type: "ASSET", subType: "MACHINERIES" },
  { accountNumber: "1400", name: "CANTER PICK UP 2016 #44089", type: "ASSET", subType: "VEHICLES" },
  { accountNumber: "1500", name: "OFFICE EQUIPMENT & TOOLS", type: "ASSET", subType: "EQUIPMENT & TOOLS" },
  { accountNumber: "1600", name: "CASH ON HAND", type: "ASSET", subType: "CASH" },
  { accountNumber: "12020001", name: "Rak Bank", type: "ASSET", subType: "BANK ACCOUNTS" },
  { accountNumber: "12030001", name: "PDC RECEIVED", type: "ASSET", subType: "PDC RECEIVED" },
  { accountNumber: "12050026", name: "AL Braiki Marble", type: "ASSET", subType: "ACCOUNTS RECEIVABLE (DEBTORS)" },
  { accountNumber: "12110022", name: "Al Mubda Althahabi Marble", type: "ASSET", subType: "ACCOUNTS RECEIVABLE (DEBTORS)" },
  { accountNumber: "12110038", name: "Palloran Marble (Machine)", type: "ASSET", subType: "ACCOUNTS RECEIVABLE (DEBTORS)" },
  { accountNumber: "12110041", name: "Royal Marble Factory L.L.C. (Machine)", type: "ASSET", subType: "ACCOUNTS RECEIVABLE (DEBTORS)" },
  { accountNumber: "12110053", name: "Gardinia Building Contracting LLC", type: "ASSET", subType: "ACCOUNTS RECEIVABLE (DEBTORS)" },
  { accountNumber: "12280006", name: "PREPAID EXP- Trade License Fee", type: "ASSET", subType: "PREPAID EXPENSES" },
  { accountNumber: "22040001", name: "Crown Real Estate ( UAQ )", type: "LIABILITY", subType: "ACCOUNTS PAYABLE (CREDITORS)" },
  { accountNumber: "29090001", name: "VAT - INPUT IMPORT/local", type: "LIABILITY", subType: "VAT PAYABLE" },
];

export async function GET() {
  try {
    for (const acc of accounts) {
      await prisma.ledgerAccount.upsert({
        where: { accountNumber: acc.accountNumber },
        update: {},
        create: acc,
      });
    }

    const alBraiki = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "12050026" } });
    const rakBank = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "12020001" } });

    if (alBraiki && rakBank) {
      const existing = await prisma.journalLine.findFirst({ where: { accountId: alBraiki.id } });
      if (!existing) {
        const date1 = new Date();
        date1.setDate(date1.getDate() - 30);
        await prisma.journalEntry.create({
          data: {
            date: date1,
            reference: "OB-001",
            description: "Opening Balance Brought Forward",
            lines: {
              create: [
                { accountId: alBraiki.id, debit: 15000, credit: 0, description: "Opening Balance" },
                { accountId: rakBank.id, debit: 0, credit: 15000, description: "Opening Balance Offset" }
              ]
            }
          }
        });

        const date2 = new Date();
        date2.setDate(date2.getDate() - 15);
        await prisma.journalEntry.create({
          data: {
            date: date2,
            reference: "INV-26-104",
            description: "Sales Invoice #104",
            lines: {
              create: [
                { accountId: alBraiki.id, debit: 5500, credit: 0, description: "Marble Supply" },
                { accountId: rakBank.id, debit: 0, credit: 5500, description: "Sales Offset" }
              ]
            }
          }
        });

        const date3 = new Date();
        await prisma.journalEntry.create({
          data: {
            date: date3,
            reference: "PR-26-089",
            description: "Payment Received via Cheque",
            lines: {
              create: [
                { accountId: rakBank.id, debit: 10000, credit: 0, description: "Bank Deposit" },
                { accountId: alBraiki.id, debit: 0, credit: 10000, description: "Payment applied to account" }
              ]
            }
          }
        });
      }
    }

    return NextResponse.json({ success: true, message: "Subledgers seeded successfully!" });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
