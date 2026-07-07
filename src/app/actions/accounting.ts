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
    where: { id: invoiceId },
    include: {
      items: {
        include: {
          jobOrderItem: {
            include: {
              itemMaster: true
            }
          }
        }
      },
      quotation: { include: { enquiry: true } },
      jobOrder: { include: { quotation: { include: { enquiry: true } } } },
      deliveryOrder: { include: { jobOrder: { include: { quotation: { include: { enquiry: true } } } } } }
    }
  });

  if (!invoice || invoice.type !== "TAX") return null;

  const existing = await prisma.journalEntry.findFirst({
    where: { reference: invoice.invoiceNumber }
  });
  if (existing) return existing;

  // ── Look up accounts by name (no hardcoded account numbers) ──────────────
  const arAcc = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "Receivable", mode: "insensitive" }, isActive: true }
  });
  const salesAcc = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "Sales Revenue", mode: "insensitive" }, isActive: true }
  });
  const vatAcc = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "VAT Payable", mode: "insensitive" }, isActive: true }
  });
  const cogsAcc = await prisma.ledgerAccount.findFirst({
    where: {
      OR: [
        { name: { contains: "Cost of Goods", mode: "insensitive" } },
        { name: { contains: "COGS",          mode: "insensitive" } },
      ],
      isActive: true
    }
  });
  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: {
      OR: [
        { name: { contains: "Inventory", mode: "insensitive" } },
        { name: { contains: "Stock",     mode: "insensitive" } },
      ],
      isActive: true
    }
  });

  if (!arAcc || !salesAcc || !vatAcc) {
    console.error(
      `generateInvoiceJournalEntry: Missing core accounts — ` +
      `AR=${!!arAcc} Sales=${!!salesAcc} VAT=${!!vatAcc}. ` +
      `Ensure your Chart of Accounts has "Receivable", "Sales Revenue", and "VAT Payable" entries.`
    );
    return null;
  }

  // ── Amounts ───────────────────────────────────────────────────────────────
  const vatAmount  = invoice.vatAmount || 0;
  const subtotal   = invoice.amount - vatAmount;           // net before VAT
  const totalDebit = invoice.amount;                       // full AR debit (subtotal + VAT)

  // Line 4 & 5: cost = itemMaster.totalCost × qty for each item
  const totalCogs = invoice.items.reduce(
    (sum, item) => sum + (item.quantity * (item.jobOrderItem?.itemMaster?.totalCost ?? 0)),
    0
  );

  // ── Resolve clientId through chain ────────────────────────────────────────
  const clientId =
    invoice.quotation?.enquiry?.clientId ||
    invoice.jobOrder?.quotation?.enquiry?.clientId ||
    invoice.deliveryOrder?.jobOrder?.quotation?.enquiry?.clientId ||
    null;

  // ── Create POSTED journal with exactly 5 lines ────────────────────────────
  const entry = await prisma.journalEntry.create({
    data: {
      date:        new Date(),
      description: `Sales Invoice: ${invoice.invoiceNumber}`,
      reference:   invoice.invoiceNumber,
      status:      "POSTED",
      sourceType:  "INVOICE",
      sourceId:    invoice.id,
      createdBy:   "SYSTEM",
      lines: {
        create: [
          // Line 1 — DR Accounts Receivable (subtotal + VAT)
          {
            accountId:   arAcc.id,
            debit:       totalDebit,
            credit:      0,
            description: `AR — ${invoice.invoiceNumber}`,
            contactId:   clientId ?? undefined,
            invoiceId:   invoice.id,
          },
          // Line 2 — CR Sales Revenue (subtotal only)
          {
            accountId:   salesAcc.id,
            debit:       0,
            credit:      subtotal,
            description: `Sales — ${invoice.invoiceNumber}`,
            invoiceId:   invoice.id,
          },
          // Line 3 — CR VAT Payable (subtotal × 5%)
          {
            accountId:   vatAcc.id,
            debit:       0,
            credit:      vatAmount,
            description: `VAT Output — ${invoice.invoiceNumber}`,
            invoiceId:   invoice.id,
          },
          // Line 4 — DR Cost of Goods Sold
          {
            accountId:   cogsAcc?.id ?? arAcc.id,
            debit:       totalCogs,
            credit:      0,
            description: `COGS — ${invoice.invoiceNumber}`,
            invoiceId:   invoice.id,
          },
          // Line 5 — CR Inventory / Stock Account
          {
            accountId:   inventoryAcc?.id ?? salesAcc.id,
            debit:       0,
            credit:      totalCogs,
            description: `Inventory relief — ${invoice.invoiceNumber}`,
            invoiceId:   invoice.id,
          },
        ]
      }
    }
  });

  // ── CustomerTransaction record ────────────────────────────────────────────
  if (clientId) {
    await prisma.customerTransaction.create({
      data: {
        clientId,
        type:           "INVOICE",
        reference:      invoice.invoiceNumber,
        description:    `Tax Invoice ${invoice.invoiceNumber}`,
        amount:         invoice.amount,
        invoiceId:      invoice.id,
        journalEntryId: entry.id,
        date:           invoice.issuedAt,
      }
    });
  }

  revalidatePath("/dashboard/accounts/journals");
  revalidatePath("/dashboard/accounts/reports/trial-balance");
  revalidatePath("/dashboard/accounts/reports/balance-sheet");
  revalidatePath("/dashboard/accounts/reports/profit-and-loss");
  revalidatePath("/dashboard/invoices");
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

    // 1a. Reject empty lines (both debit=0 and credit=0)
    const emptyLine = data.lines.find(l => l.debit === 0 && l.credit === 0);
    if (emptyLine) {
      throw new Error("Empty lines not allowed");
    }

    const totalDebit  = data.lines.reduce((sum, l) => sum + l.debit,  0);
    const totalCredit = data.lines.reduce((sum, l) => sum + l.credit, 0);

    // 1b. Reject unbalanced entries
    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      throw new Error("Journal is not balanced");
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

    // POSTED entries are immutable — must use reverseJournalEntry instead
    if (entry.status === "POSTED") {
      throw new Error("Posted entries cannot be modified");
    }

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

export async function generateVendorBillJournalEntry(billId: string) {
  const bill = await prisma.vendorBill.findUnique({
    where: { id: billId },
    include: { supplier: true }
  });

  if (!bill) return null;

  // Idempotency — never create a duplicate journal for the same bill
  const existing = await prisma.journalEntry.findFirst({
    where: { reference: bill.billNumber }
  });
  if (existing) return existing;

  // ── Look up accounts by name (no hardcoded account numbers) ──────────────
  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: {
      OR: [
        { name: { contains: "Inventory", mode: "insensitive" } },
        { name: { contains: "Stock",     mode: "insensitive" } },
      ],
      isActive: true
    }
  });
  const vatReceivableAcc = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "VAT Receivable", mode: "insensitive" }, isActive: true }
  });
  const apAcc = await prisma.ledgerAccount.findFirst({
    where: { name: { contains: "Accounts Payable", mode: "insensitive" }, isActive: true }
  });

  if (!inventoryAcc || !apAcc) {
    console.error(
      `generateVendorBillJournalEntry: Missing core accounts — ` +
      `Inventory=${!!inventoryAcc} AP=${!!apAcc}. ` +
      `Ensure your Chart of Accounts has "Inventory"/"Stock" and "Accounts Payable" entries.`
    );
    return null;
  }

  // ── Amounts ───────────────────────────────────────────────────────────────
  const vatAmount  = bill.vatAmount || 0;
  const subtotal   = bill.amount - vatAmount;  // bill amount excluding VAT
  const totalAmount = bill.amount;             // subtotal + VAT = full AP credit

  // ── Create POSTED journal with exactly 3 lines ────────────────────────────
  const entry = await prisma.journalEntry.create({
    data: {
      date:        new Date(),
      description: `Purchase Bill: ${bill.billNumber}`,
      reference:   bill.billNumber,
      status:      "POSTED",
      sourceType:  "BILL",
      sourceId:    bill.id,
      createdBy:   "SYSTEM",
      lines: {
        create: [
          // Line 1 — DR Inventory Account (subtotal excl. VAT)
          {
            accountId:   inventoryAcc.id,
            debit:       subtotal,
            credit:      0,
            description: `Inventory — ${bill.billNumber} (${bill.vendorName})`,
            billId:      bill.id,
          },
          // Line 2 — DR VAT Receivable (input tax)
          // Falls back to Inventory account if VAT Receivable not in CoA
          {
            accountId:   (vatReceivableAcc ?? inventoryAcc).id,
            debit:       vatAmount,
            credit:      0,
            description: `VAT Input — ${bill.billNumber}`,
            billId:      bill.id,
          },
          // Line 3 — CR Accounts Payable (full bill total incl. VAT)
          {
            accountId:   apAcc.id,
            debit:       0,
            credit:      totalAmount,
            description: `AP — ${bill.billNumber} (${bill.vendorName})`,
            contactId:   bill.supplierId ?? undefined,
            billId:      bill.id,
          },
        ]
      }
    }
  });

  // ── Link journal entry back to the bill ───────────────────────────────────
  await prisma.vendorBill.update({
    where: { id: bill.id },
    data:  { journalEntryId: entry.id }
  });

  revalidatePath("/dashboard/accounts/journals");
  revalidatePath("/dashboard/accounts/reports/trial-balance");
  revalidatePath("/dashboard/accounts/reports/balance-sheet");
  revalidatePath("/dashboard/accounts/reports/profit-and-loss");
  return entry;
}

export async function reverseJournalEntry(originalId: string, reversalDate: Date = new Date(), reason: string = "Reversal") {
  try {
    const original = await prisma.journalEntry.findUnique({
      where: { id: originalId },
      include: { lines: true }
    });

    if (!original) throw new Error("Original journal entry not found");
    if (original.status === "VOIDED") throw new Error("Journal entry is already reversed/voided");

    // 1. Validate Accounting Period Locks for Reversal Date
    const closedPeriod = await prisma.accountingPeriod.findFirst({
      where: {
        status: "CLOSED",
        startDate: { lte: reversalDate },
        endDate: { gte: reversalDate }
      }
    });

    if (closedPeriod) {
      throw new Error(`Cannot reverse entry on this date. The accounting period '${closedPeriod.name}' is CLOSED.`);
    }

    // 2. Create the reversal entry
    const reversedLines = original.lines.map(line => ({
      accountId: line.accountId,
      debit: line.credit, // Swap debit and credit
      credit: line.debit, // Swap debit and credit
      description: `Reversal of: ${line.description || ''}`,
      contactId: line.contactId,
      invoiceId: line.invoiceId,
      billId: line.billId
    }));

    const reversalEntry = await prisma.journalEntry.create({
      data: {
        date:        reversalDate,
        description: `Reversal: ${original.description} - ${reason}`,
        reference:   `REV-${original.reference || original.id.substring(0, 6)}`,
        status:      "POSTED",
        sourceType:  "MANUAL",
        reversalOf:  originalId,   // ← links back to the original entry
        createdBy:   "SYSTEM",
        lines: {
          create: reversedLines
        }
      }
    });

    // 3. Mark the original as voided
    await prisma.journalEntry.update({
      where: { id: original.id },
      data: { status: "VOIDED" }
    });

    revalidatePath("/dashboard/accounts/journals");
    revalidatePath("/dashboard/accounts/reports/subledger");
    revalidatePath("/dashboard/accounts/reports/trial-balance");
    revalidatePath("/dashboard/accounts/reports/profit-and-loss");
    return { success: true, entry: reversalEntry };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
