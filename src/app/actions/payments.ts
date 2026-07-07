"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { createJournalEntry } from "./accounting"

export async function getPaymentReceipts() {
  return await prisma.paymentReceipt.findMany({
    include: {
      invoice: {
        select: { id: true, invoiceNumber: true, clientName: true }
      },
      account: {
        select: { name: true }
      },
      journalEntry: {
        include: {
          lines: {
            include: {
              account: { select: { name: true, accountNumber: true } }
            }
          }
        }
      }
    },
    orderBy: { date: 'desc' }
  });
}

export async function recordPaymentReceipt(data: {
  invoiceId: string;
  amount: number;
  date: Date;
  accountId: string; // The bank/cash account
  paymentMode: string;
  reference?: string;
  dueDate?: Date;
  notes?: string;
}) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: data.invoiceId },
    include: { items: true }
  });

  if (!invoice) throw new Error("Invoice not found");

  const bankAccount = await prisma.ledgerAccount.findUnique({ where: { id: data.accountId } });
  if (!bankAccount) throw new Error("Bank Account not found");

  // Get Accounts Receivable
  const arAccount = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "1205" } // DEBTORS
  });
  if (!arAccount) throw new Error("Accounts Receivable (1205) not found in Chart of Accounts");

  // 1. Create the Double Entry Journal
  const journalDescription = `Payment Received for Invoice ${invoice.invoiceNumber}${data.reference ? ' - Ref: ' + data.reference : ''}`;
  
  const journalResult = await createJournalEntry({
    date: data.date,
    description: journalDescription,
    reference: data.reference,
    lines: [
      {
        accountId: bankAccount.id, // Debit Bank
        debit: data.amount,
        credit: 0
      },
      {
        accountId: arAccount.id, // Credit AR
        debit: 0,
        credit: data.amount
      }
    ]
  });

  if (!journalResult.success || !journalResult.entry) {
    throw new Error(journalResult.error || "Failed to create journal entry for payment");
  }

  // 2. Calculate New Invoice Status
  const newAmountPaid = invoice.amountPaid + data.amount;
  let newStatus = invoice.status;
  // Account for floating point precision issues
  if (newAmountPaid >= invoice.amount - 0.01) {
    newStatus = "PAID";
  } else if (newAmountPaid > 0) {
    newStatus = "PARTIAL";
  }

  // 3. Generate Receipt Number
  const count = await prisma.paymentReceipt.count();
  const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

  // 4. Save Payment Receipt
  const receipt = await prisma.paymentReceipt.create({
    data: {
      receiptNumber,
      date: data.date,
      amount: data.amount,
      reference: data.reference,
      paymentMode: data.paymentMode,
      dueDate: data.dueDate,
      notes: data.notes,
      invoiceId: invoice.id,
      accountId: bankAccount.id,
      journalEntryId: journalResult.entry.id
    }
  });

  // 5. Update Invoice
  await prisma.invoice.update({
    where: { id: invoice.id },
    data: {
      amountPaid: newAmountPaid,
      status: newStatus
    }
  });

  revalidatePath("/dashboard/accounts/payments-received");
  revalidatePath(`/dashboard/invoices/${invoice.id}`);
  revalidatePath("/dashboard/invoices");

  return receipt;
}
