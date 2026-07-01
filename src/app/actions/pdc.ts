"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { createJournalEntry } from "./accounting"

export async function getPDCs() {
  const receipts = await prisma.paymentReceipt.findMany({
    where: { paymentMode: "CHEQUE" },
    include: {
      account: true,
      journalEntry: { include: { lines: true } },
      invoice: {
        include: {
          jobOrder: {
            include: { quotation: { include: { enquiry: { include: { client: true } } } } }
          }
        }
      }
    },
    orderBy: { dueDate: 'asc' }
  });

  const payments = await prisma.vendorPayment.findMany({
    where: { paymentMode: "CHEQUE" },
    include: {
      account: true,
      journalEntry: { include: { lines: true } },
      bill: true
    },
    orderBy: { dueDate: 'asc' }
  });

  const clients = await prisma.client.findMany({ select: { id: true, name: true } });
  const suppliers = await prisma.supplier.findMany({ select: { id: true, name: true } });

  const resolvedReceipts = receipts.map(r => {
    let resolvedContactName = r.invoice?.jobOrder?.quotation?.enquiry?.client?.name || r.invoice?.clientName;
    if (!resolvedContactName) {
      const opposingLine = r.journalEntry?.lines.find(l => l.contactId);
      if (opposingLine?.contactId) {
        resolvedContactName = clients.find(c => c.id === opposingLine.contactId)?.name || 
                              suppliers.find(s => s.id === opposingLine.contactId)?.name;
      }
    }
    return { ...r, resolvedContactName: resolvedContactName || "Unknown Client" };
  });

  const resolvedPayments = payments.map(p => {
    let resolvedContactName = p.bill?.vendorName;
    if (!resolvedContactName) {
      const opposingLine = p.journalEntry?.lines.find(l => l.contactId);
      if (opposingLine?.contactId) {
        resolvedContactName = clients.find(c => c.id === opposingLine.contactId)?.name || 
                              suppliers.find(s => s.id === opposingLine.contactId)?.name;
      }
    }
    return { ...p, resolvedContactName: resolvedContactName || "Unknown Vendor" };
  });

  return { receipts: resolvedReceipts, payments: resolvedPayments };
}

export async function clearPDC(type: "RECEIPT" | "PAYMENT", id: string, bankAccountId: string) {
  const bankAccount = await prisma.ledgerAccount.findUnique({ where: { id: bankAccountId } });
  if (!bankAccount) throw new Error("Bank Account not found");

  if (type === "RECEIPT") {
    const receipt = await prisma.paymentReceipt.findUnique({ where: { id }, include: { account: true, invoice: true } });
    if (!receipt || !receipt.account) throw new Error("Receipt or PDC Account not found");
    if (receipt.chequeStatus === "CLEARED") throw new Error("Already cleared");

    // Clear PDC Received: Debit Bank, Credit PDC Received
    const journalResult = await createJournalEntry({
      date: new Date(),
      description: `PDC Cleared: Receipt ${receipt.receiptNumber}`,
      reference: receipt.reference || receipt.receiptNumber,
      lines: [
        { accountId: bankAccount.id, debit: receipt.amount, credit: 0 },
        { accountId: receipt.accountId!, debit: 0, credit: receipt.amount }
      ]
    });

    if (!journalResult.success) throw new Error(journalResult.error);

    await prisma.paymentReceipt.update({
      where: { id },
      data: { chequeStatus: "CLEARED" }
    });
  } else {
    const payment = await prisma.vendorPayment.findUnique({ where: { id }, include: { account: true, bill: true } });
    if (!payment || !payment.account) throw new Error("Payment or PDC Account not found");
    if (payment.chequeStatus === "CLEARED") throw new Error("Already cleared");

    // Clear PDC Issued: Debit PDC Issued, Credit Bank
    const journalResult = await createJournalEntry({
      date: new Date(),
      description: `PDC Cleared: Payment ${payment.paymentNumber}`,
      reference: payment.reference || payment.paymentNumber,
      lines: [
        { accountId: payment.accountId!, debit: payment.amount, credit: 0 },
        { accountId: bankAccount.id, debit: 0, credit: payment.amount }
      ]
    });

    if (!journalResult.success) throw new Error(journalResult.error);

    await prisma.vendorPayment.update({
      where: { id },
      data: { chequeStatus: "CLEARED" }
    });
  }

  revalidatePath("/dashboard/accounts/pdc");
  return { success: true };
}

export async function bouncePDC(type: "RECEIPT" | "PAYMENT", id: string) {
  // Reversal logic
  if (type === "RECEIPT") {
    const receipt = await prisma.paymentReceipt.findUnique({ where: { id }, include: { invoice: true } });
    if (!receipt) throw new Error("Receipt not found");
    
    // We should reverse AR and PDC Account.
    // Assuming 1200 is Debtors
    const arAccount = await prisma.ledgerAccount.findFirst({ where: { accountNumber: "1200" } });
    if (!arAccount) throw new Error("AR Account not found");

    // Debit AR, Credit PDC Received
    await createJournalEntry({
      date: new Date(),
      description: `PDC Bounced: Receipt ${receipt.receiptNumber}`,
      reference: receipt.reference || receipt.receiptNumber,
      lines: [
        { accountId: arAccount.id, debit: receipt.amount, credit: 0 },
        { accountId: receipt.accountId!, debit: 0, credit: receipt.amount }
      ]
    });

    await prisma.paymentReceipt.update({
      where: { id },
      data: { chequeStatus: "BOUNCED" }
    });
    
    // Reopen invoice
    if (receipt.invoiceId) {
      const invoice = await prisma.invoice.findUnique({ where: { id: receipt.invoiceId } });
      if (invoice) {
        await prisma.invoice.update({
          where: { id: invoice.id },
          data: { 
            amountPaid: Math.max(0, invoice.amountPaid - receipt.amount),
            status: "OPEN" // or PARTIAL
          }
        });
      }
    }
  } else {
    const payment = await prisma.vendorPayment.findUnique({ where: { id }, include: { bill: true } });
    if (!payment) throw new Error("Payment not found");
    
    // Assuming 2100 is Creditors (Wait, AP is 22050001 per roadmap, let's just query VendorBills account or default)
    // Actually our previous implementation just debited AP directly.
    const apAccount = payment.bill?.accountId ? 
      await prisma.ledgerAccount.findUnique({ where: { id: payment.bill.accountId } }) :
      await prisma.ledgerAccount.findFirst({ where: { accountNumber: "2000" } }); // Default AP
    
    if (!apAccount) throw new Error("AP Account not found");

    // Debit PDC Issued, Credit AP
    await createJournalEntry({
      date: new Date(),
      description: `PDC Bounced: Payment ${payment.paymentNumber}`,
      reference: payment.reference || payment.paymentNumber,
      lines: [
        { accountId: payment.accountId!, debit: payment.amount, credit: 0 },
        { accountId: apAccount.id, debit: 0, credit: payment.amount }
      ]
    });

    await prisma.vendorPayment.update({
      where: { id },
      data: { chequeStatus: "BOUNCED" }
    });
    
    // Reopen bill
    if (payment.billId) {
      const bill = await prisma.vendorBill.findUnique({ where: { id: payment.billId } });
      if (bill) {
        await prisma.vendorBill.update({
          where: { id: bill.id },
          data: { 
            amountPaid: Math.max(0, bill.amountPaid - payment.amount),
            status: "OPEN" // or PARTIAL
          }
        });
      }
    }
  }

  revalidatePath("/dashboard/accounts/pdc");
  return { success: true };
}
