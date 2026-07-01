import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Ensure basic accounts exist
    const getOrMakeAccount = async (accNumber: string, name: string, type: string, isControl: boolean = false, parentId?: string) => {
      let acc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: accNumber } });
      if (!acc) {
        acc = await prisma.ledgerAccount.create({
          data: { accountNumber: accNumber, name, type, isControlAccount: isControl, parentId, isActive: true }
        });
      }
      return acc;
    };

    const vatAccount = await getOrMakeAccount("2909", "VAT ACCOUNT", "LIABILITY", true);
    const vatInput = await getOrMakeAccount("29090001", "VAT INPUT (PURCHASES)", "LIABILITY", false, vatAccount.id);
    const vatOutput = await getOrMakeAccount("29090002", "VAT OUTPUT (SALES)", "LIABILITY", false, vatAccount.id);

    const salesMain = await getOrMakeAccount("4101", "SALES", "REVENUE", true);
    const salesAcc = await getOrMakeAccount("41010001", "LOCAL SALES", "REVENUE", false, salesMain.id);

    const arMain = await getOrMakeAccount("1205", "DEBTORS", "ASSET", true);
    const arAcc = await getOrMakeAccount("12050001", "CLIENT DEBTORS", "ASSET", false, arMain.id);

    const apMain = await getOrMakeAccount("2205", "CREDITORS", "LIABILITY", true);
    const apAcc = await getOrMakeAccount("22050001", "SUPPLIER CREDITORS", "LIABILITY", false, apMain.id);

    const bankMain = await getOrMakeAccount("1202", "BANK", "ASSET", true);
    const bankAcc = await getOrMakeAccount("12020001", "EMIRATES NBD", "ASSET", false, bankMain.id);

    const expenseMain = await getOrMakeAccount("6101", "GENERAL EXPENSES", "EXPENSE", true);
    const expenseAcc = await getOrMakeAccount("61010001", "OFFICE SUPPLIES", "EXPENSE", false, expenseMain.id);

    // 2. Client SARGUNESH BALU
    const client = await prisma.client.upsert({
      where: { email: "sargunesh.client@example.com" },
      update: {},
      create: {
        name: "SARGUNESH BALU (Client)",
        email: "sargunesh.client@example.com",
        phone: "+971501234567",
        trn: "100234567890123",
        clientCode: "CLI-SB-001"
      }
    });

    const supplier = await prisma.supplier.upsert({
      where: { email: "sargunesh.vendor@example.com" },
      update: {},
      create: {
        name: "SARGUNESH BALU (Vendor)",
        email: "sargunesh.vendor@example.com",
        trn: "200123456789012",
        supplierCode: "SUP-SB-001"
      }
    });

    // Workflow 1: Standard Sale (10,000 + 5% VAT = 10,500)
    const inv1 = await prisma.invoice.upsert({
      where: { invoiceNumber: "INV-SB-001" },
      update: {},
      create: {
        invoiceNumber: "INV-SB-001",
        clientName: client.name,
        clientTrn: client.trn,
        clientEmail: client.email,
        issuedAt: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        amount: 10000,
        vatAmount: 500,
        amountPaid: 10500,
        status: "PAID"
      }
    });

    const jeSale1 = await prisma.journalEntry.findFirst({ where: { reference: "INV-SB-001" }});
    if (!jeSale1) {
      await prisma.journalEntry.create({
        data: {
          reference: "INV-SB-001",
          description: `Sale to ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: arAcc.id, debit: 10500, credit: 0, description: "AR" },
              { accountId: salesAcc.id, debit: 0, credit: 10000, description: "Sales Revenue" },
              { accountId: vatOutput.id, debit: 0, credit: 500, description: "VAT Output" }
            ]
          }
        }
      });
    }

    const jeRcpt1 = await prisma.journalEntry.findFirst({ where: { reference: "RCPT-SB-001" }});
    if (!jeRcpt1) {
      const je = await prisma.journalEntry.create({
        data: {
          reference: "RCPT-SB-001",
          description: `Payment received from ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: bankAcc.id, debit: 10500, credit: 0, description: "Bank Transfer" },
              { accountId: arAcc.id, debit: 0, credit: 10500, description: "AR Settlement" }
            ]
          }
        }
      });
      await prisma.paymentReceipt.create({
        data: {
          receiptNumber: "RCPT-SB-001",
          invoiceId: inv1.id,
          amount: 10500,
          accountId: bankAcc.id,
          paymentMode: "BANK_TRANSFER",
          notes: "Workflow 1 Payment",
          journalEntryId: je.id
        }
      });
    }

    // Workflow 2: Standard Purchase (5,000 + 5% VAT = 5,250)
    const bill2 = await prisma.vendorBill.upsert({
      where: { billNumber: "BILL-SB-002" },
      update: {},
      create: {
        billNumber: "BILL-SB-002",
        vendorName: supplier.name,
        date: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        amount: 5000,
        vatAmount: 250,
        amountPaid: 5250,
        status: "PAID"
      }
    });

    const jePurch2 = await prisma.journalEntry.findFirst({ where: { reference: "BILL-SB-002" }});
    if (!jePurch2) {
      await prisma.journalEntry.create({
        data: {
          reference: "BILL-SB-002",
          description: `Purchase from ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: expenseAcc.id, debit: 5000, credit: 0, description: "Purchase Expense" },
              { accountId: vatInput.id, debit: 250, credit: 0, description: "VAT Input" },
              { accountId: apAcc.id, debit: 0, credit: 5250, description: "AP" }
            ]
          }
        }
      });
    }

    const jePay2 = await prisma.journalEntry.findFirst({ where: { reference: "PAY-SB-002" }});
    if (!jePay2) {
      const je = await prisma.journalEntry.create({
        data: {
          reference: "PAY-SB-002",
          description: `Payment to ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: apAcc.id, debit: 5250, credit: 0, description: "AP Settlement" },
              { accountId: bankAcc.id, debit: 0, credit: 5250, description: "Bank Out" }
            ]
          }
        }
      });
      await prisma.vendorPayment.create({
        data: {
          paymentNumber: "PAY-SB-002",
          billId: bill2.id,
          amount: 5250,
          accountId: bankAcc.id,
          paymentMode: "BANK_TRANSFER",
          notes: "Workflow 2 Payment",
          journalEntryId: je.id
        }
      });
    }

    // Workflow 3: PDC Sale (Sale -> PDC -> Cleared) (15,000 + 750 VAT = 15,750)
    const inv3 = await prisma.invoice.upsert({
      where: { invoiceNumber: "INV-SB-003" },
      update: {},
      create: {
        invoiceNumber: "INV-SB-003",
        clientName: client.name,
        clientTrn: client.trn,
        clientEmail: client.email,
        issuedAt: new Date(),
        dueDate: new Date(),
        amount: 15000,
        vatAmount: 750,
        amountPaid: 15750,
        status: "PAID"
      }
    });

    const jeSale3 = await prisma.journalEntry.findFirst({ where: { reference: "INV-SB-003" }});
    if (!jeSale3) {
      await prisma.journalEntry.create({
        data: {
          reference: "INV-SB-003",
          description: `PDC Sale to ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: arAcc.id, debit: 15750, credit: 0, description: "AR" },
              { accountId: salesAcc.id, debit: 0, credit: 15000, description: "Sales Revenue" },
              { accountId: vatOutput.id, debit: 0, credit: 750, description: "VAT Output" }
            ]
          }
        }
      });
    }

    const jePdcClear = await prisma.journalEntry.findFirst({ where: { reference: "PDC-CHQ-111" }});
    if (!jePdcClear) {
      const je = await prisma.journalEntry.create({
        data: {
          reference: "PDC-CHQ-111",
          description: `PDC Cleared for ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: bankAcc.id, debit: 15750, credit: 0, description: "Bank Transfer (PDC)" },
              { accountId: arAcc.id, debit: 0, credit: 15750, description: "AR Settlement (PDC)" }
            ]
          }
        }
      });
      await prisma.paymentReceipt.create({
        data: {
          receiptNumber: "PDC-CHQ-111",
          invoiceId: inv3.id,
          amount: 15750,
          accountId: bankAcc.id,
          paymentMode: "CHEQUE",
          chequeStatus: "CLEARED",
          notes: "Cleared PDC",
          dueDate: new Date(),
          journalEntryId: je.id
        }
      });
    }

    // Workflow 4: PDC Purchase (Purchase -> PDC -> Cleared) (8,000 + 400 VAT = 8,400)
    const bill4 = await prisma.vendorBill.upsert({
      where: { billNumber: "BILL-SB-004" },
      update: {},
      create: {
        billNumber: "BILL-SB-004",
        vendorName: supplier.name,
        date: new Date(),
        dueDate: new Date(),
        amount: 8000,
        vatAmount: 400,
        amountPaid: 8400,
        status: "PAID"
      }
    });

    const jePurch4 = await prisma.journalEntry.findFirst({ where: { reference: "BILL-SB-004" }});
    if (!jePurch4) {
      await prisma.journalEntry.create({
        data: {
          reference: "BILL-SB-004",
          description: `PDC Purchase from ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: expenseAcc.id, debit: 8000, credit: 0, description: "Purchase Expense" },
              { accountId: vatInput.id, debit: 400, credit: 0, description: "VAT Input" },
              { accountId: apAcc.id, debit: 0, credit: 8400, description: "AP" }
            ]
          }
        }
      });
    }

    const jePdcPay = await prisma.journalEntry.findFirst({ where: { reference: "PDC-CHQ-222" }});
    if (!jePdcPay) {
      const je = await prisma.journalEntry.create({
        data: {
          reference: "PDC-CHQ-222",
          description: `PDC Cleared to ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: apAcc.id, debit: 8400, credit: 0, description: "AP Settlement (PDC)" },
              { accountId: bankAcc.id, debit: 0, credit: 8400, description: "Bank Out (PDC)" }
            ]
          }
        }
      });
      await prisma.vendorPayment.create({
        data: {
          paymentNumber: "PDC-CHQ-222",
          billId: bill4.id,
          amount: 8400,
          accountId: bankAcc.id,
          paymentMode: "CHEQUE",
          chequeStatus: "CLEARED",
          notes: "Cleared Payable PDC",
          dueDate: new Date(),
          journalEntryId: je.id
        }
      });
    }

    // Workflow 5: Direct Expense (Petty Cash/Bank directly for Office Supplies) (1,000 AED)
    const jeExp5 = await prisma.journalEntry.findFirst({ where: { reference: "EXP-SB-005" }});
    if (!jeExp5) {
      await prisma.journalEntry.create({
        data: {
          reference: "EXP-SB-005",
          description: "Direct Expense: Office Supplies - Sargunesh Balu",
          status: "POSTED",
          lines: {
            create: [
              { accountId: expenseAcc.id, debit: 1000, credit: 0, description: "Office Supplies" },
              { accountId: bankAcc.id, debit: 0, credit: 1000, description: "Bank Out" }
            ]
          }
        }
      });
    }

    return NextResponse.json({ success: true, message: "SARGUNESH BALU Workflow data seeded successfully!" })
  } catch (error: any) {
    console.error("Workflow Seeding error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed workflow data" }, { status: 500 })
  }
}
