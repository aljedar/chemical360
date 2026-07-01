"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function createLedgerAccount(data: {
  accountNumber?: string;
  name: string;
  type: string;
  subType?: string;
  isActive?: boolean;
  parentId?: string;
}) {
  try {
    let finalAccountNumber = data.accountNumber;

    if (data.parentId) {
      const parent = await prisma.ledgerAccount.findUnique({ where: { id: data.parentId } });
      if (!parent) throw new Error("Parent account not found");
      
      const children = await prisma.ledgerAccount.findMany({
        where: { parentId: parent.id },
        orderBy: { accountNumber: 'desc' },
        take: 1
      });

      if (children.length > 0) {
        // Increment the last 4 digits
        const lastCode = children[0].accountNumber;
        const last4 = parseInt(lastCode.slice(4));
        finalAccountNumber = parent.accountNumber + String(last4 + 1).padStart(4, '0');
      } else {
        // First child
        finalAccountNumber = parent.accountNumber + "0001";
      }
    }

    if (!finalAccountNumber) {
      throw new Error("Account number is required if no parent is selected");
    }

    const existing = await prisma.ledgerAccount.findUnique({
      where: { accountNumber: finalAccountNumber }
    });

    if (existing) {
      throw new Error(`Account number ${finalAccountNumber} already exists`);
    }

    const account = await prisma.ledgerAccount.create({
      data: {
        accountNumber: finalAccountNumber,
        name: data.name,
        type: data.type,
        subType: data.subType || null,
        isActive: data.isActive !== false,
        parentId: data.parentId || null
      }
    });

    revalidatePath("/dashboard/accounts/chart");
    return { success: true, account };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateLedgerAccount(id: string, data: {
  accountNumber: string;
  name: string;
  type: string;
  subType?: string;
  isActive?: boolean;
}) {
  try {
    const existing = await prisma.ledgerAccount.findUnique({
      where: { accountNumber: data.accountNumber }
    });

    if (existing && existing.id !== id) {
      throw new Error(`Account number ${data.accountNumber} already exists`);
    }

    const account = await prisma.ledgerAccount.update({
      where: { id },
      data: {
        accountNumber: data.accountNumber,
        name: data.name,
        type: data.type,
        subType: data.subType || null,
        isActive: data.isActive,
      }
    });

    revalidatePath("/dashboard/accounts/chart");
    revalidatePath(`/dashboard/accounts/chart/${id}`);
    return { success: true, account };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteLedgerAccount(id: string) {
  try {
    // Check if there are any journal lines
    const linesCount = await prisma.journalLine.count({
      where: { accountId: id }
    });

    if (linesCount > 0) {
      // Soft deactivate instead of delete
      const account = await prisma.ledgerAccount.update({
        where: { id },
        data: { isActive: false }
      });
      revalidatePath("/dashboard/accounts/chart");
      return { success: true, deactivated: true, account };
    }

    // Safe to delete completely
    await prisma.ledgerAccount.delete({
      where: { id }
    });

    revalidatePath("/dashboard/accounts/chart");
    return { success: true, deleted: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAccountLedger(id: string) {
  return await prisma.ledgerAccount.findUnique({
    where: { id },
    include: {
      journalLines: {
        include: {
          journalEntry: true
        },
        orderBy: {
          journalEntry: { date: 'desc' }
        }
      }
    }
  });
}

export async function seedChartOfAccounts(accounts: any[]) {
  // Bulk import via CSV
  try {
    const created = await prisma.$transaction(
      accounts.map((acc) => 
        prisma.ledgerAccount.upsert({
          where: { accountNumber: acc.accountNumber },
          update: {
            name: acc.name,
            type: acc.type,
            subType: acc.subType,
          },
          create: {
            accountNumber: acc.accountNumber,
            name: acc.name,
            type: acc.type,
            subType: acc.subType,
          }
        })
      )
    );
    
    revalidatePath("/dashboard/accounts/chart");
    return { success: true, count: created.length };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function generateInvoiceJournalEntry(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId }
  });

  if (!invoice || invoice.type !== "TAX") return null;

  // Prevent duplicate journals
  const existing = await prisma.journalEntry.findFirst({
    where: { reference: invoice.invoiceNumber }
  });
  if (existing) return existing;

  // Fetch accounts by code
  const debtorsAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "1205" } });
  const salesAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "4101" } });
  const vatAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "2909" } });

  if (!debtorsAcc || !salesAcc || !vatAcc) {
    console.error("Missing core ledger accounts for invoicing. Make sure to seed 1205, 4101, and 2909.");
    return null;
  }

  const salesAmount = invoice.amount - (invoice.vatAmount || 0);

  const entry = await prisma.journalEntry.create({
    data: {
      description: `Sales Invoice: ${invoice.invoiceNumber}`,
      reference: invoice.invoiceNumber,
      status: "POSTED",
      createdBy: "SYSTEM",
      lines: {
        create: [
          // Debit Debtors (Total Amount)
          { accountId: debtorsAcc.id, debit: invoice.amount, credit: 0 },
          // Credit Sales (Subtotal)
          { accountId: salesAcc.id, debit: 0, credit: salesAmount },
          // Credit VAT (VAT Amount)
          { accountId: vatAcc.id, debit: 0, credit: invoice.vatAmount || 0 }
        ]
      }
    }
  });

  revalidatePath("/dashboard/accounts/journals");
  return entry;
}

export async function generateInventoryJournalEntry(minNumber: string, totalCost: number) {
  // Prevent duplicate journals
  const existing = await prisma.journalEntry.findFirst({
    where: { reference: minNumber }
  });
  if (existing) return existing;

  // Fetch accounts by code
  const costOfSalesAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "51010001" } });
  const inventoryAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "12060001" } }); // Typical inventory account code, assuming we seed it

  if (!costOfSalesAcc || !inventoryAcc) {
    console.error("Missing Cost of Sales or Inventory ledger accounts. Ensure they are created.");
    return null;
  }

  const entry = await prisma.journalEntry.create({
    data: {
      description: `Inventory Usage: MIN ${minNumber}`,
      reference: minNumber,
      status: "POSTED",
      createdBy: "SYSTEM",
      lines: {
        create: [
          // Debit Cost of Sales
          { accountId: costOfSalesAcc.id, debit: totalCost, credit: 0 },
          // Credit Inventory
          { accountId: inventoryAcc.id, debit: 0, credit: totalCost }
        ]
      }
    }
  });

  revalidatePath("/dashboard/accounts/journals");
  return entry;
}

export async function createJournalEntry(data: {
  date: Date;
  reference?: string;
  description: string;
  sourceType?: string;
  sourceId?: string;
  lines: { 
    accountId: string; 
    debit: number; 
    credit: number; 
    description?: string; 
    contactId?: string;
    invoiceId?: string;
    billId?: string;
    chequeRef?: string;
    chequeDate?: string;
  }[];
}) {
  try {
    // 1. Validate Accounting Period Locks
    const closedPeriod = await prisma.accountingPeriod.findFirst({
      where: {
        status: "CLOSED",
        startDate: { lte: data.date },
        endDate: { gte: data.date }
      }
    });

    if (closedPeriod) {
      throw new Error(`Cannot post journal entry. The accounting period '${closedPeriod.name}' for this date is CLOSED.`);
    }

    const totalDebit = data.lines.reduce((sum, l) => sum + l.debit, 0);
    const totalCredit = data.lines.reduce((sum, l) => sum + l.credit, 0);

    // Strict Double-Entry validation (math using EPSILON for floats)
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error(`Debits and Credits must balance. Debits: ${totalDebit}, Credits: ${totalCredit}`);
    }

    const entry = await prisma.journalEntry.create({
      data: {
        date: data.date,
        reference: data.reference,
        description: data.description,
        status: "POSTED",
        sourceType: data.sourceType || "MANUAL",
        sourceId: data.sourceId,
        createdBy: "SYSTEM", // Will tie to auth user later
        lines: {
          create: data.lines.map(l => ({
            accountId: l.accountId,
            debit: l.debit,
            credit: l.credit,
            description: l.description,
            contactId: l.contactId || null,
            invoiceId: l.invoiceId || null,
            billId: l.billId || null
          }))
        }
      },
      include: { lines: true }
    });

    // 2. Process Invoices & Vendor Bills
    for (const l of data.lines) {
      if (l.invoiceId && l.credit > 0) {
        const inv = await prisma.invoice.findUnique({ where: { id: l.invoiceId }});
        if (inv) {
          const newAmountPaid = inv.amountPaid + l.credit;
          const status = newAmountPaid >= inv.amount - 0.01 ? "PAID" : "PARTIAL";
          await prisma.invoice.update({
            where: { id: l.invoiceId },
            data: { amountPaid: newAmountPaid, status }
          });
        }
      } else if (l.billId && l.debit > 0) {
        const bill = await prisma.vendorBill.findUnique({ where: { id: l.billId }});
        if (bill) {
          const newAmountPaid = bill.amountPaid + l.debit;
          const status = newAmountPaid >= bill.amount - 0.01 ? "PAID" : "PARTIAL";
          await prisma.vendorBill.update({
            where: { id: l.billId },
            data: { amountPaid: newAmountPaid, status }
          });
        }
      }
    }

    // 3. Process PaymentReceipts & VendorPayments (for Bank/PDC reconciliation)
    const bankDebitLine = data.lines.find(l => l.debit > 0 && (l.chequeRef || l.chequeDate));
    const bankCreditLine = data.lines.find(l => l.credit > 0 && (l.chequeRef || l.chequeDate));
    
    if (bankDebitLine) {
       const debtorCredit = data.lines.find(l => l.credit > 0 && l.contactId);
       const count = await prisma.paymentReceipt.count();
       const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
       
       await prisma.paymentReceipt.create({
         data: {
           receiptNumber,
           date: data.date,
           amount: bankDebitLine.debit,
           reference: bankDebitLine.chequeRef || data.reference,
           paymentMode: bankDebitLine.chequeRef ? "CHEQUE" : "BANK_TRANSFER",
           dueDate: bankDebitLine.chequeDate ? new Date(bankDebitLine.chequeDate) : undefined,
           invoiceId: debtorCredit?.invoiceId || null,
           accountId: bankDebitLine.accountId,
           journalEntryId: entry.id
         }
       });
    } else if (bankCreditLine) {
       const creditorDebit = data.lines.find(l => l.debit > 0 && l.contactId);
       const count = await prisma.vendorPayment.count();
       const paymentNumber = `PAY-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
       
       await prisma.vendorPayment.create({
         data: {
           paymentNumber,
           date: data.date,
           amount: bankCreditLine.credit,
           reference: bankCreditLine.chequeRef || data.reference,
           paymentMode: bankCreditLine.chequeRef ? "CHEQUE" : "BANK_TRANSFER",
           dueDate: bankCreditLine.chequeDate ? new Date(bankCreditLine.chequeDate) : undefined,
           billId: creditorDebit?.billId || null,
           accountId: bankCreditLine.accountId,
           journalEntryId: entry.id
         }
       });
    }

    revalidatePath("/dashboard/accounts/journals");
    revalidatePath("/dashboard/accounts/chart");
    revalidatePath("/dashboard/accounts/reports/subledger");
    revalidatePath("/dashboard/accounts/reports/trial-balance");
    revalidatePath("/dashboard/accounts/reports/balance-sheet");
    revalidatePath("/dashboard/accounts/reports/profit-and-loss");
    revalidatePath("/dashboard/treasury/pdc");
    revalidatePath("/dashboard/treasury/banking");
    revalidatePath("/dashboard/sales/invoices");
    return { success: true, entry };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteJournalEntry(id: string) {
  try {
    const entry = await prisma.journalEntry.findUnique({
      where: { id },
      include: { 
        lines: true,
        paymentReceipt: true,
        vendorPayment: true
      }
    });

    if (!entry) throw new Error("Journal entry not found");

    // 1. Revert Invoices / Bills if they were affected
    for (const l of entry.lines) {
      if (l.invoiceId && l.credit > 0) {
        const inv = await prisma.invoice.findUnique({ where: { id: l.invoiceId }});
        if (inv) {
          const newAmountPaid = Math.max(0, inv.amountPaid - l.credit);
          const status = newAmountPaid > 0 ? "PARTIAL" : "ISSUED";
          await prisma.invoice.update({
            where: { id: l.invoiceId },
            data: { amountPaid: newAmountPaid, status }
          });
        }
      } else if (l.billId && l.debit > 0) {
        const bill = await prisma.vendorBill.findUnique({ where: { id: l.billId }});
        if (bill) {
          const newAmountPaid = Math.max(0, bill.amountPaid - l.debit);
          const status = newAmountPaid > 0 ? "PARTIAL" : "RECEIVED";
          await prisma.vendorBill.update({
            where: { id: l.billId },
            data: { amountPaid: newAmountPaid, status }
          });
        }
      }
    }

    // 2. Delete linked receipts / payments first due to foreign key constraints
    if (entry.paymentReceipt) {
      await prisma.paymentReceipt.delete({ where: { id: entry.paymentReceipt.id } });
    }
    if (entry.vendorPayment) {
      await prisma.vendorPayment.delete({ where: { id: entry.vendorPayment.id } });
    }

    // 3. Delete the Journal Entry (cascades to lines)
    await prisma.journalEntry.delete({ where: { id } });

    revalidatePath("/dashboard/accounts/journals");
    revalidatePath("/dashboard/accounts/chart");
    revalidatePath("/dashboard/accounts/reports/subledger");
    revalidatePath("/dashboard/accounts/reports/trial-balance");
    revalidatePath("/dashboard/accounts/reports/balance-sheet");
    revalidatePath("/dashboard/accounts/reports/profit-and-loss");
    revalidatePath("/dashboard/treasury/pdc");
    revalidatePath("/dashboard/treasury/banking");
    revalidatePath("/dashboard/sales/invoices");

    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
