import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding complete workflow data...");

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

  // 2. Create Client & Quotation -> Invoice flow
  const client = await prisma.client.upsert({
    where: { email: "testclient@example.com" },
    update: {},
    create: {
      name: "Global Tech LLC",
      email: "testclient@example.com",
      phone: "+971501234567",
      trn: "100234567890123"
    }
  });

  const enquiry = await prisma.enquiry.upsert({
    where: { enquiryNumber: "ENQ-WF-001" },
    update: {},
    create: {
      enquiryNumber: "ENQ-WF-001",
      clientId: client.id,
      description: "Need office workstations",
      status: "QUOTED"
    }
  });

  const quotation = await prisma.quotation.upsert({
    where: { quotationNumber: "QT-WF-001" },
    update: {},
    create: {
      quotationNumber: "QT-WF-001",
      enquiryId: enquiry.id,
      status: "APPROVED",
      finalStatus: "APPROVED",
      clientResponse: "APPROVED",
      quotationItems: {
        create: [
          { itemCode: "ITM-001", name: "Premium Workstation", unitPrice: 2000, qty: 5 }
        ]
      }
    }
  });

  const invoice = await prisma.invoice.upsert({
    where: { invoiceNumber: "INV-WF-001" },
    update: {},
    create: {
      invoiceNumber: "INV-WF-001",
      type: "TAX",
      quotationId: quotation.id,
      amount: 10000,
      vatAmount: 500, // 5% VAT
      status: "SENT",
      clientName: client.name,
      clientTrn: client.trn,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      items: {
        create: [
          { description: "Premium Workstation", unitPrice: 2000, quantity: 5, total: 10000 }
        ]
      }
    }
  });

  // Create Journal Entry for the Sales Invoice
  // Debit AR: 10500, Credit Sales: 10000, Credit VAT Output: 500
  const jeSales = await prisma.journalEntry.create({
    data: {
      reference: invoice.invoiceNumber,
      description: `Sales Invoice ${invoice.invoiceNumber} to ${client.name}`,
      status: "POSTED",
      lines: {
        create: [
          { accountId: arAcc.id, debit: 10500, credit: 0, description: "Total Receivable" },
          { accountId: salesAcc.id, debit: 0, credit: 10000, description: "Sales Revenue" },
          { accountId: vatOutput.id, debit: 0, credit: 500, description: "VAT Output (5%)" },
        ]
      }
    }
  });

  // Client pays the invoice
  const receipt = await prisma.paymentReceipt.upsert({
    where: { receiptNumber: "RCPT-WF-001" },
    update: {},
    create: {
      receiptNumber: "RCPT-WF-001",
      invoiceId: invoice.id,
      amount: 10500,
      accountId: bankAcc.id,
      paymentMode: "BANK_TRANSFER",
      notes: "Payment in full",
      journalEntryId: (await prisma.journalEntry.create({
        data: {
          reference: "RCPT-WF-001",
          description: `Payment received from ${client.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: bankAcc.id, debit: 10500, credit: 0, description: "Bank Transfer" },
              { accountId: arAcc.id, debit: 0, credit: 10500, description: "AR Settlement" }
            ]
          }
        }
      })).id
    }
  });

  // Update invoice status
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: { status: "PAID", amountPaid: 10500 }
  });

  // 3. Create Supplier & Vendor Bill flow
  const supplier = await prisma.supplier.upsert({
    where: { email: "supplier@example.com" },
    update: {},
    create: {
      name: "Office Supplies Co",
      email: "supplier@example.com",
      trn: "200123456789012"
    }
  });

  const vendorBill = await prisma.vendorBill.upsert({
    where: { billNumber: "BILL-WF-001" },
    update: {},
    create: {
      billNumber: "BILL-WF-001",
      vendorName: supplier.name,
      amount: 2000,
      vatAmount: 100, // 5% VAT
      status: "OPEN",
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // 15 days
    }
  });

  // Create Journal Entry for the Vendor Bill
  // Debit Expense: 2000, Debit VAT Input: 100, Credit AP: 2100
  const jeBill = await prisma.journalEntry.create({
    data: {
      reference: vendorBill.billNumber,
      description: `Vendor Bill ${vendorBill.billNumber} from ${supplier.name}`,
      status: "POSTED",
      lines: {
        create: [
          { accountId: expenseAcc.id, debit: 2000, credit: 0, description: "Office Supplies Expense" },
          { accountId: vatInput.id, debit: 100, credit: 0, description: "VAT Input (5%)" },
          { accountId: apAcc.id, debit: 0, credit: 2100, description: "Total Payable" },
        ]
      }
    }
  });

  // Company pays the vendor bill
  const vendorPayment = await prisma.vendorPayment.upsert({
    where: { paymentNumber: "PAY-WF-001" },
    update: {},
    create: {
      paymentNumber: "PAY-WF-001",
      billId: vendorBill.id,
      amount: 2100,
      accountId: bankAcc.id,
      paymentMode: "BANK_TRANSFER",
      notes: "Paid in full",
      journalEntryId: (await prisma.journalEntry.create({
        data: {
          reference: "PAY-WF-001",
          description: `Payment to ${supplier.name}`,
          status: "POSTED",
          lines: {
            create: [
              { accountId: apAcc.id, debit: 2100, credit: 0, description: "AP Settlement" },
              { accountId: bankAcc.id, debit: 0, credit: 2100, description: "Bank Transfer Out" }
            ]
          }
        }
      })).id
    }
  });

  // Update bill status
  await prisma.vendorBill.update({
    where: { id: vendorBill.id },
    data: { status: "PAID", amountPaid: 2100 }
  });

  console.log("Seeding complete!");
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
