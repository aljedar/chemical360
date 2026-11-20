"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { createJournalEntry } from "./accounting"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getPDCs() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  // Fetch BOTH "PDC" and "CHEQUE" payment modes so all post-dated instruments appear
  const receipts = await prisma.paymentReceipt.findMany({
    where: { paymentMode: { in: ["PDC", "CHEQUE"] } },
    include: {
      account: true,
      journalEntry: { include: { lines: true } },
      customerTransactions: true,
      invoice: {
        include: {
          jobOrder: {
            include: { quotation: { include: { enquiry: { include: { client: true } } } } }
          },
          quotation: { include: { enquiry: { include: { client: true } } } },
          deliveryOrder: {
            include: { jobOrder: { include: { quotation: { include: { enquiry: { include: { client: true } } } } } } }
          }
        }
      }
    },
    orderBy: { dueDate: "asc" }
  });

  const payments = await prisma.vendorPayment.findMany({
    where: { paymentMode: { in: ["PDC", "CHEQUE"] } },
    include: {
      account: true,
      journalEntry: { include: { lines: true } },
      bill: true
    },
    orderBy: { dueDate: "asc" }
  });

  const clients   = await prisma.client.findMany({ where: { isDeleted: false }, select: { id: true, name: true } });
  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, select: { id: true, name: true } });

  const resolvedReceipts = receipts.map(r => {
    // Try every chain to find the client name
    const resolvedContactName =
      r.invoice?.clientName ||
      r.invoice?.jobOrder?.quotation?.enquiry?.client?.name ||
      r.invoice?.quotation?.enquiry?.client?.name ||
      r.invoice?.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.name ||
      (() => {
        if (r.customerTransactions && r.customerTransactions.length > 0) {
          const clientId = r.customerTransactions[0].clientId;
          const client = clients.find(c => c.id === clientId);
          if (client) return client.name;
        }

        const line = r.journalEntry?.lines.find(l => l.contactId)
        return line?.contactId
          ? clients.find(c => c.id === line.contactId)?.name ||
            suppliers.find(s => s.id === line.contactId)?.name
          : null
      })() ||
      "Unknown Client"
    return { ...r, resolvedContactName }
  });

  const resolvedPayments = payments.map(p => {
    const resolvedContactName =
      p.bill?.vendorName ||
      (() => {
        const line = p.journalEntry?.lines.find(l => l.contactId)
        return line?.contactId
          ? clients.find(c => c.id === line.contactId)?.name ||
            suppliers.find(s => s.id === line.contactId)?.name
          : null
      })() ||
      "Unknown Vendor"
    return { ...p, resolvedContactName }
  });

  return { receipts: resolvedReceipts, payments: resolvedPayments };
}

export async function clearPDC(
  type: "RECEIPT" | "PAYMENT", 
  id: string, 
  bankAccountId: string,
  clearanceDate?: string | Date
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return { success: false, error: "Unauthorized" };

    return await prisma.$transaction(async (tx) => {
      const bankAccount = await tx.ledgerAccount.findUnique({ where: { id: bankAccountId } });
      if (!bankAccount) return { success: false, error: "Bank Account not found" };

      if (type === "RECEIPT") {
        const receipt = await tx.paymentReceipt.findUnique({ where: { id }, include: { account: true, invoice: true } });
        if (!receipt || !receipt.account) return { success: false, error: "Receipt or PDC Account not found" };
        if (receipt.chequeStatus === "CLEARED") return { success: false, error: "Already cleared" };

        const rawRef = receipt.reference || receipt.receiptNumber;
        let clearanceRef = `CLR-${rawRef}`;
        const existingRef = await tx.journalEntry.findFirst({ where: { reference: clearanceRef } });
        if (existingRef) {
          clearanceRef = `CLR-${rawRef}-${Date.now().toString().slice(-4)}`;
        }

        const effectiveDate = clearanceDate
          ? new Date(clearanceDate)
          : (receipt.dueDate ? new Date(receipt.dueDate) : (receipt.date ? new Date(receipt.date) : new Date()));

        // DR Main Bank / CR PDC Received  (moves money from PDC holding into real bank)
        const journalResult = await createJournalEntry({
          date:        effectiveDate,
          description: `PDC Cleared: ${receipt.receiptNumber}${receipt.reference ? ` (Cheque #${receipt.reference})` : ''}`,
          reference:   clearanceRef,
          sourceType:  "PDC_CLEARANCE",
          sourceId:    receipt.id,
          lines: [
            { accountId: bankAccount.id,    debit: receipt.amount, credit: 0,              description: `Cheque deposited — ${receipt.receiptNumber}` },
            { accountId: receipt.accountId!, debit: 0,              credit: receipt.amount, description: `PDC cleared — ${receipt.receiptNumber}` }
          ]
        }, tx);
        if (!journalResult.success) throw new Error(journalResult.error || "Failed to post clearance journal entry");

        await tx.paymentReceipt.update({ where: { id }, data: { chequeStatus: "CLEARED" } });

      } else {
        const payment = await tx.vendorPayment.findUnique({ where: { id }, include: { account: true, bill: true } });
        if (!payment || !payment.account) return { success: false, error: "Payment or PDC Account not found" };
        if (payment.chequeStatus === "CLEARED") return { success: false, error: "Already cleared" };

        const rawRef = payment.reference || payment.paymentNumber;
        let clearanceRef = `CLR-${rawRef}`;
        const existingRef = await tx.journalEntry.findFirst({ where: { reference: clearanceRef } });
        if (existingRef) {
          clearanceRef = `CLR-${rawRef}-${Date.now().toString().slice(-4)}`;
        }

        const effectiveDate = clearanceDate
          ? new Date(clearanceDate)
          : (payment.dueDate ? new Date(payment.dueDate) : (payment.date ? new Date(payment.date) : new Date()));

        // DR PDC Issued / CR Main Bank
        const journalResult = await createJournalEntry({
          date:        effectiveDate,
          description: `PDC Cleared: ${payment.paymentNumber}${payment.reference ? ` (Cheque #${payment.reference})` : ''}`,
          reference:   clearanceRef,
          sourceType:  "PDC_CLEARANCE",
          sourceId:    payment.id,
          lines: [
            { accountId: payment.accountId!, debit: payment.amount, credit: 0,               description: `PDC issued cleared — ${payment.paymentNumber}` },
            { accountId: bankAccount.id,     debit: 0,               credit: payment.amount,  description: `Bank out — ${payment.paymentNumber}` }
          ]
        }, tx);
        if (!journalResult.success) throw new Error(journalResult.error || "Failed to post clearance journal entry");

        await tx.vendorPayment.update({ where: { id }, data: { chequeStatus: "CLEARED" } });
      }

      revalidatePath("/dashboard/accounts/pdc");
      revalidatePath("/dashboard/treasury/pdc");
      return { success: true };
    });
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to clear cheque" };
  }
}

export async function bouncePDC(type: "RECEIPT" | "PAYMENT", id: string) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return { success: false, error: "Unauthorized" };

    if (type === "RECEIPT") {
      const receipt = await prisma.paymentReceipt.findUnique({ 
        where: { id }, 
        include: { 
          invoice: {
            include: {
              jobOrder: { include: { quotation: { include: { enquiry: true } } } },
              quotation: { include: { enquiry: true } },
              deliveryOrder: { include: { jobOrder: { include: { quotation: { include: { enquiry: true } } } } } }
            }
          } 
        } 
      });
      if (!receipt) return { success: false, error: "Receipt not found" };

      // AR account by name (not hardcoded number)
      const arAccount = await prisma.ledgerAccount.findFirst({
        where: { name: { contains: "Receivable", mode: "insensitive" }, isActive: true }
      });
      if (!arAccount) return { success: false, error: "Accounts Receivable account not found" };

      const rawRef = receipt.reference || receipt.receiptNumber;
      let bounceRef = `BNC-${rawRef}`;
      const existingRef = await prisma.journalEntry.findFirst({ where: { reference: bounceRef } });
      if (existingRef) {
        bounceRef = `BNC-${rawRef}-${Date.now().toString().slice(-4)}`;
      }

      const entry = await createJournalEntry({
        date:        new Date(),
        description: `PDC Bounced: ${receipt.receiptNumber}`,
        reference:   bounceRef,
        sourceType:  "PDC_BOUNCE",
        sourceId:    receipt.id,
        lines: [
          { accountId: arAccount.id,       debit: receipt.amount, credit: 0 },
          { accountId: receipt.accountId!, debit: 0,               credit: receipt.amount }
        ]
      });
      if (!entry.success || !entry.entry) {
        return { success: false, error: entry.error || "Failed to create bounce journal entry" };
      }

      await prisma.paymentReceipt.update({ where: { id }, data: { chequeStatus: "BOUNCED" } });

      // Identify clientId to create CustomerTransaction
      const clientId =
        receipt.invoice?.jobOrder?.quotation?.enquiry?.clientId ||
        receipt.invoice?.quotation?.enquiry?.clientId ||
        receipt.invoice?.deliveryOrder?.jobOrder?.quotation?.enquiry?.clientId ||
        receipt.invoice?.jobOrder?.clientId ||
        receipt.invoice?.deliveryOrder?.jobOrder?.clientId ||
        null;

      if (clientId && entry.success && entry.entry) {
        await prisma.customerTransaction.create({
          data: {
            clientId,
            type: "PAYMENT", // Usually bounced cheques appear as a reversal payment or journal
            reference: `BOUNCE-${receipt.receiptNumber}`,
            description: `PDC Bounced — ${receipt.receiptNumber}`,
            amount: receipt.amount, // Positive amount to add back to balance
            journalEntryId: entry.entry.id,
            date: new Date(),
            invoiceId: receipt.invoiceId,
          }
        });
      }

      if (receipt.invoiceId) {
        const inv = await prisma.invoice.findUnique({ where: { id: receipt.invoiceId } });
        if (inv) {
          const newPaid = Math.max(0, inv.amountPaid - receipt.amount)
          await prisma.invoice.update({
            where: { id: inv.id },
            data:  { amountPaid: newPaid, status: newPaid > 0 ? "PARTIAL" : "SENT" }
          });
        }
      }

    } else {
      const payment = await prisma.vendorPayment.findUnique({ where: { id }, include: { bill: true } });
      if (!payment) return { success: false, error: "Payment not found" };

      // AP account by name
      const apAccount = await prisma.ledgerAccount.findFirst({
        where: { name: { contains: "Accounts Payable", mode: "insensitive" }, isActive: true }
      });
      if (!apAccount) return { success: false, error: "Accounts Payable account not found" };

      const rawRef = payment.reference || payment.paymentNumber;
      let bounceRef = `BNC-${rawRef}`;
      const existingRef = await prisma.journalEntry.findFirst({ where: { reference: bounceRef } });
      if (existingRef) {
        bounceRef = `BNC-${rawRef}-${Date.now().toString().slice(-4)}`;
      }

      // DR PDC Issued / CR AP (re-opens the payable)
      const entry = await createJournalEntry({
        date:        new Date(),
        description: `PDC Bounced: ${payment.paymentNumber}`,
        reference:   bounceRef,
        sourceType:  "PDC_BOUNCE",
        sourceId:    payment.id,
        lines: [
          { accountId: payment.accountId!, debit: payment.amount, credit: 0 },
          { accountId: apAccount.id,       debit: 0,               credit: payment.amount }
        ]
      });
      if (!entry.success || !entry.entry) {
        return { success: false, error: entry.error || "Failed to create bounce journal entry" };
      }

      await prisma.vendorPayment.update({ where: { id }, data: { chequeStatus: "BOUNCED" } });

      if (payment.billId) {
        const bill = await prisma.vendorBill.findUnique({ where: { id: payment.billId } });
        if (bill) {
          const newPaid = Math.max(0, bill.amountPaid - payment.amount)
          await prisma.vendorBill.update({
            where: { id: bill.id },
            data:  { amountPaid: newPaid, status: newPaid > 0 ? "PARTIAL" : "OPEN" }
          });
        }
      }
    }

    revalidatePath("/dashboard/accounts/pdc");
    revalidatePath("/dashboard/treasury/pdc");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to bounce cheque" };
  }
}
