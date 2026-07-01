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
    const expenseAcc = await getOrMakeAccount("61010001", "PURCHASE EXPENSE", "EXPENSE", false, expenseMain.id);

    // ==============================================
    // 1. CLIENT CYCLE: CRM TECH
    // ==============================================
    const client = await prisma.client.upsert({
      where: { email: "info@crmtech.com" },
      update: {},
      create: {
        name: "CRM TECH",
        email: "info@crmtech.com",
        phone: "+971500000001",
        clientCode: "CLI-CRM-001"
      }
    });

    const enquiry = await prisma.enquiry.upsert({
      where: { enquiryNumber: "ENQ-CRM-001" },
      update: {},
      create: {
        enquiryNumber: "ENQ-CRM-001",
        description: "Software System Implementation",
        clientId: client.id,
        status: "APPROVED"
      }
    });

    const quotation = await prisma.quotation.upsert({
      where: { quotationNumber: "QT-CRM-001" },
      update: {},
      create: {
        quotationNumber: "QT-CRM-001",
        enquiryId: enquiry.id,
        status: "APPROVED"
      }
    });

    const jobOrder = await prisma.jobOrder.upsert({
      where: { jobOrderNumber: "JO-CRM-001" },
      update: {},
      create: {
        jobOrderNumber: "JO-CRM-001",
        clientId: client.id,
        quotationId: quotation.id,
        status: "COMPLETED",
        totalPrice: 25000
      }
    });

    const deliveryOrder = await prisma.deliveryOrder.upsert({
      where: { doNumber: "DO-CRM-001" },
      update: {},
      create: {
        doNumber: "DO-CRM-001",
        jobOrderId: jobOrder.id,
        date: new Date(),
        status: "DELIVERED"
      }
    });

    const invSale = await prisma.invoice.upsert({
      where: { invoiceNumber: "INV-CRM-001" },
      update: {},
      create: {
        invoiceNumber: "INV-CRM-001",
        clientName: client.name,
        clientEmail: client.email,
        jobOrderId: jobOrder.id,
        deliveryOrderId: deliveryOrder.id,
        issuedAt: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        amount: 25000,
        vatAmount: 1250,
        amountPaid: 26250,
        status: "PAID"
      }
    });

    const jeSale = await prisma.journalEntry.findFirst({ where: { reference: "INV-CRM-001" }});
    if (!jeSale) {
      await prisma.journalEntry.create({
        data: {
          reference: "INV-CRM-001",
          description: `Sale to ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: arAcc.id, debit: 26250, credit: 0, description: "AR" },
              { accountId: salesAcc.id, debit: 0, credit: 25000, description: "Sales Revenue" },
              { accountId: vatOutput.id, debit: 0, credit: 1250, description: "VAT Output" }
            ]
          }
        }
      });
    }

    const jeRcpt = await prisma.journalEntry.findFirst({ where: { reference: "RCPT-CRM-001" }});
    if (!jeRcpt) {
      const je = await prisma.journalEntry.create({
        data: {
          reference: "RCPT-CRM-001",
          description: `Payment received from ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: bankAcc.id, debit: 26250, credit: 0, description: "Bank Transfer" },
              { accountId: arAcc.id, debit: 0, credit: 26250, description: "AR Settlement" }
            ]
          }
        }
      });
      await prisma.paymentReceipt.create({
        data: {
          receiptNumber: "RCPT-CRM-001",
          invoiceId: invSale.id,
          amount: 26250,
          accountId: bankAcc.id,
          paymentMode: "BANK_TRANSFER",
          notes: "CRM TECH Cycle Complete",
          journalEntryId: je.id
        }
      });
    }

    // ==============================================
    // 2. VENDOR CYCLE: CRM TECH 2
    // ==============================================
    const supplier = await prisma.supplier.upsert({
      where: { email: "vendor@crmtech2.com" },
      update: {},
      create: {
        name: "CRM TECH 2",
        email: "vendor@crmtech2.com",
        supplierCode: "SUP-CRM-002"
      }
    });

    const po = await prisma.purchaseOrder.upsert({
      where: { poNumber: "PO-CRM-002" },
      update: {},
      create: {
        poNumber: "PO-CRM-002",
        supplierId: supplier.id,
        controlStatus: "APPROVED",
        deliveryStatus: "RECEIVED",
        totalCost: 18523,
        items: {
          create: [
            { description: "Software Licenses", unit: "LCS", qty: 1, unitCost: 18523, totalValue: 18523 }
          ]
        }
      }
    });

    const billVendor = await prisma.vendorBill.upsert({
      where: { billNumber: "BILL-CRM-002" },
      update: {},
      create: {
        billNumber: "BILL-CRM-002",
        vendorName: supplier.name,
        date: new Date(),
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        amount: 18523,
        vatAmount: 926.15,
        amountPaid: 19449.15,
        status: "PAID"
      }
    });

    const jePurch = await prisma.journalEntry.findFirst({ where: { reference: "BILL-CRM-002" }});
    if (!jePurch) {
      await prisma.journalEntry.create({
        data: {
          reference: "BILL-CRM-002",
          description: `Purchase from ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: expenseAcc.id, debit: 18523, credit: 0, description: "Purchase Expense" },
              { accountId: vatInput.id, debit: 926.15, credit: 0, description: "VAT Input" },
              { accountId: apAcc.id, debit: 0, credit: 19449.15, description: "AP" }
            ]
          }
        }
      });
    }

    const jePay = await prisma.journalEntry.findFirst({ where: { reference: "PAY-CRM-002" }});
    if (!jePay) {
      const je = await prisma.journalEntry.create({
        data: {
          reference: "PAY-CRM-002",
          description: `Payment to ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: apAcc.id, debit: 19449.15, credit: 0, description: "AP Settlement" },
              { accountId: bankAcc.id, debit: 0, credit: 19449.15, description: "Bank Out" }
            ]
          }
        }
      });
      await prisma.vendorPayment.create({
        data: {
          paymentNumber: "PAY-CRM-002",
          billId: billVendor.id,
          amount: 19449.15,
          accountId: bankAcc.id,
          paymentMode: "BANK_TRANSFER",
          notes: "CRM TECH 2 Cycle Complete",
          journalEntryId: je.id
        }
      });
    }

    return NextResponse.json({ success: true, message: "CRM TECH and CRM TECH 2 workflows seeded successfully!" });
  } catch (error: any) {
    console.error("Workflow Seeding error:", error);
    return NextResponse.json({ error: error.message || "Failed to seed workflow data" }, { status: 500 });
  }
}
