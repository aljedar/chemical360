"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { createJournalEntry } from "./accounting"

export async function getVendorBills() {
  return await prisma.vendorBill.findMany({
    include: {
      account: { select: { name: true } }
    },
    orderBy: { date: 'desc' }
  });
}

export async function createVendorBill(data: {
  vendorName: string;
  billNumber: string;
  date: Date;
  dueDate?: Date;
  amount: number;
  vatAmount: number;
  accountId: string; // The expense or AP account for the bill
  notes?: string;
  items: { description: string; quantity: number; unitPrice: number; total: number }[];
}) {
  // Check for duplicate bill number
  const existing = await prisma.vendorBill.findUnique({
    where: { billNumber: data.billNumber }
  });
  if (existing) throw new Error(`Bill number ${data.billNumber} already exists`);

  const bill = await prisma.vendorBill.create({
    data: {
      vendorName: data.vendorName,
      billNumber: data.billNumber,
      date: data.date,
      dueDate: data.dueDate,
      amount: data.amount,
      vatAmount: data.vatAmount,
      accountId: data.accountId,
      notes: data.notes,
      status: "OPEN",
      items: {
        create: data.items
      }
    }
  });

  // Fetch Accounts Payable and VAT Input
  const apAccount = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "2000" } }); // Typical AP
  const vatInputAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "1300" } }); // Typical VAT Input
  const expenseAcc = await prisma.ledgerAccount.findUnique({ where: { id: data.accountId } });

  if (apAccount && expenseAcc) {
    const lines = [];
    const expenseSubtotal = data.amount - data.vatAmount;

    // Debit Expense
    lines.push({ accountId: expenseAcc.id, debit: expenseSubtotal, credit: 0 });

    // Debit VAT Input
    if (data.vatAmount > 0 && vatInputAcc) {
      lines.push({ accountId: vatInputAcc.id, debit: data.vatAmount, credit: 0 });
    }

    // Credit Accounts Payable
    lines.push({ accountId: apAccount.id, debit: 0, credit: data.amount });

    const journalResult = await createJournalEntry({
      date: data.date,
      description: `Vendor Bill: ${data.billNumber} from ${data.vendorName}`,
      reference: data.billNumber,
      lines
    });

    if (journalResult.success && journalResult.entry) {
      await prisma.vendorBill.update({
        where: { id: bill.id },
        data: { journalEntryId: journalResult.entry.id }
      });
    }
  }

  revalidatePath("/dashboard/accounts/vendor-bills");
  revalidatePath("/dashboard/accounts/journals");
  return bill;
}

export async function getVendorPayments() {
  return await prisma.vendorPayment.findMany({
    include: {
      bill: { select: { billNumber: true, vendorName: true } },
      account: { select: { name: true } }
    },
    orderBy: { date: 'desc' }
  });
}

export async function recordVendorPayment(data: {
  billId: string;
  amount: number;
  date: Date;
  accountId: string; // The bank/cash account
  paymentMode: string;
  reference?: string;
  dueDate?: Date;
  notes?: string;
}) {
  const bill = await prisma.vendorBill.findUnique({
    where: { id: data.billId }
  });

  if (!bill) throw new Error("Vendor Bill not found");

  const bankAccount = await prisma.ledgerAccount.findUnique({ where: { id: data.accountId } });
  if (!bankAccount) throw new Error("Bank Account not found");

  // Get Accounts Payable
  const apAccount = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "2000" } // Assuming 2000 is AP
  });
  if (!apAccount) throw new Error("Accounts Payable (2000) not found in Chart of Accounts");

  const supplier = await prisma.supplier.findFirst({
    where: { name: bill.vendorName }
  });

  // 1. Double Entry
  const journalDescription = `Payment to Vendor ${bill.vendorName} for Bill ${bill.billNumber}${data.reference ? ' - Ref: ' + data.reference : ''}`;
  
  const journalResult = await createJournalEntry({
    date: data.date,
    description: journalDescription,
    reference: data.reference,
    lines: [
      {
        accountId: apAccount.id, // Debit AP
        debit: data.amount,
        credit: 0
      },
      {
        accountId: bankAccount.id, // Credit Bank
        debit: 0,
        credit: data.amount
      }
    ]
  });

  if (!journalResult.success || !journalResult.entry) {
    throw new Error(journalResult.error || "Failed to create journal entry for vendor payment");
  }

  // 2. Update Bill Status
  const newAmountPaid = bill.amountPaid + data.amount;
  let newStatus = bill.status;
  if (newAmountPaid >= bill.amount - 0.01) {
    newStatus = "PAID";
  } else if (newAmountPaid > 0) {
    newStatus = "PARTIAL";
  }

  // 3. Generate Payment Number
  const count = await prisma.vendorPayment.count();
  const paymentNumber = `VPAY-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

  // 4. Save Payment
  const payment = await prisma.vendorPayment.create({
    data: {
      paymentNumber,
      date: data.date,
      amount: data.amount,
      reference: data.reference,
      paymentMode: data.paymentMode,
      dueDate: data.dueDate,
      notes: data.notes,
      billId: bill.id,
      accountId: bankAccount.id,
      journalEntryId: journalResult.entry.id
    }
  });

  // 5. Update Bill
  await prisma.vendorBill.update({
    where: { id: bill.id },
    data: {
      amountPaid: newAmountPaid,
      status: newStatus
    }
  });

  revalidatePath("/dashboard/accounts/vendor-payments");
  revalidatePath("/dashboard/accounts/vendor-bills");
  revalidatePath("/dashboard/accounts/journals");

  return payment;
}
