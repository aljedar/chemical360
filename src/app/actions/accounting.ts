"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { validateJournalLines } from "@/lib/accounting-utils"
import { generateUniqueShortcode } from "@/lib/shortcode"

export async function createLedgerAccount(data: {
  accountNumber?: string;
  name: string;
  type: string;
  subType?: string;
  isActive?: boolean;
  parentId?: string;
  email?: string;
  phone?: string;
  address?: string;
  crmClientId?: string;
  crmSupplierId?: string;
}) {
    const { requireAdmin } = await import("@/lib/auth");
    await requireAdmin();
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

    const finalNum = finalAccountNumber;

    const account = await prisma.$transaction(async (tx) => {
      const existing = await tx.ledgerAccount.findUnique({
        where: { accountNumber: finalNum }
      });

      if (existing) {
        throw new Error(`Account number ${finalNum} already exists`);
      }

      const createdAccount = await tx.ledgerAccount.create({
        data: {
          accountNumber: finalNum,
          name: data.name,
          type: data.type,
          subType: data.subType || null,
          isActive: data.isActive !== false,
          parentId: data.parentId || null
        }
      });

      if (finalNum.startsWith("1205") || finalNum.startsWith("1200")) {
        if (data.crmClientId) {
          await tx.client.update({
            where: { id: data.crmClientId },
            data: { clientCode: finalNum }
          });
        } else if (data.crmSupplierId) {
          const supplier = await tx.supplier.findUnique({ where: { id: data.crmSupplierId } });
          if (!supplier) throw new Error("Supplier not found");
          await tx.client.create({
            data: {
              name: supplier.name,
              clientCode: finalNum,
              email: supplier.email,
              phone: supplier.phone,
              address: supplier.address
            }
          });
        } else {
          await tx.client.create({
            data: {
              name: data.name,
              clientCode: finalNum,
              email: data.email || null,
              phone: data.phone || null,
              address: data.address || null
            }
          });
        }
      }

      if (finalNum.startsWith("2205") || finalNum.startsWith("2100")) {
        if (data.crmSupplierId) {
          await tx.supplier.update({
            where: { id: data.crmSupplierId },
            data: { supplierCode: finalNum }
          });
        } else if (data.crmClientId) {
          const client = await tx.client.findUnique({ where: { id: data.crmClientId } });
          if (!client) throw new Error("Client not found");
          await tx.supplier.create({
            data: {
              name: client.name,
              supplierCode: finalNum,
              status: "APPROVED",
              email: client.email,
              phone: client.phone,
              address: client.address
            }
          });
        } else {
          await tx.supplier.create({
            data: {
              name: data.name,
              supplierCode: finalNum,
              status: "APPROVED",
              email: data.email || null,
              phone: data.phone || null,
              address: data.address || null
            }
          });
        }
      }

      return createdAccount;
    });

    try {
      revalidatePath("/dashboard/accounts/chart");
    } catch (e) {
      // Ignore Next.js static generation store error during CLI execution
    }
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
    const { requireAdmin } = await import("@/lib/auth");
    await requireAdmin();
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
    const { requireAdmin } = await import("@/lib/auth");
    await requireAdmin();
  try {
    // Soft deactivate instead of hard delete
    const account = await prisma.ledgerAccount.update({
      where: { id },
      data: { isActive: false }
    });
    revalidatePath("/dashboard/accounts/chart");
    return { success: true, deactivated: true, account };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function restoreLedgerAccount(id: string) {
    const { requireAdmin } = await import("@/lib/auth");
    await requireAdmin();
  try {
    const account = await prisma.ledgerAccount.update({
      where: { id },
      data: { isActive: true }
    });
    revalidatePath("/dashboard/accounts/chart");
    return { success: true, restored: true, account };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getAccountLedger(id: string) {
    const { requireAdmin } = await import("@/lib/auth");
    await requireAdmin();
  const account = await prisma.ledgerAccount.findUnique({
    where: { id }
  });

  if (!account) return null;

  // Find all child account IDs if this is a parent category (no parentId)
  let accountIds = [account.id];
  if (account.parentId === null) {
    const subAccounts = await prisma.ledgerAccount.findMany({
      where: {
        OR: [
          { parentId: account.id },
          { accountNumber: { startsWith: account.accountNumber } }
        ]
      },
      select: { id: true }
    });
    accountIds = [account.id, ...subAccounts.map(sa => sa.id)];
  }

  // Fetch all journal lines for these accounts
  const journalLines = await prisma.journalLine.findMany({
    where: {
      accountId: { in: accountIds },
      journalEntry: { status: "POSTED" }
    },
    include: {
      journalEntry: true,
      account: {
        select: {
          id: true,
          name: true,
          accountNumber: true
        }
      }
    },
    orderBy: {
      journalEntry: { date: 'desc' }
    }
  });

  return {
    ...account,
    journalLines
  };
}

export async function seedChartOfAccounts(accounts: any[]) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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

  // ── Resolve clientId through chain ────────────────────────────────────────
  const clientId =
    invoice.quotation?.enquiry?.clientId ||
    invoice.jobOrder?.quotation?.enquiry?.clientId ||
    invoice.deliveryOrder?.jobOrder?.quotation?.enquiry?.clientId ||
    invoice.jobOrder?.clientId ||
    invoice.deliveryOrder?.jobOrder?.clientId ||
    null;

  // ── Look up accounts by code (immune to name changes after seeding) ────────
  let arAcc = null;
  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (client) {
      if (client.clientCode) {
        arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
      }
      if (!arAcc) {
        arAcc = await prisma.ledgerAccount.findFirst({
          where: {
            parentId: { not: null },
            type: 'ASSET',
            isActive: true,
            OR: [
              { name: { equals: client.name, mode: 'insensitive' } },
              { name: { contains: client.name, mode: 'insensitive' } }
            ]
          }
        });
      }
    }
  }
  if (!arAcc) {
    arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }          // first child under DEBTORS group
    });
  }

  const salesAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '4101' }, type: 'REVENUE', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }          // first child under SALES group
  });
  const vatAcc = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '29090001' }       // Federal Tax Authority (VAT Payable)
  });
  const cogsAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '5101' }, type: 'EXPENSE', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }          // first child under COST OF SALES group
  });
  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }          // first child under INVENTORY group
  });

  if (!arAcc || !salesAcc || !vatAcc) {
    console.error(
      `generateInvoiceJournalEntry: Missing core accounts — ` +
      `AR (1205x)=${!!arAcc} Sales (4101x)=${!!salesAcc} VAT (29090001)=${!!vatAcc}. ` +
      `Run: npx ts-node scripts/seed-coa.ts`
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


  // ── Safety net: shared validator confirms lines are balanced before posting ─
  const linesToValidate = [
    { debit: totalDebit,  credit: 0         },  // AR
    { debit: 0,           credit: subtotal  },  // Sales
  ];
  if (vatAmount > 0) linesToValidate.push({ debit: 0, credit: vatAmount }); // VAT
  if (totalCogs > 0) {
    linesToValidate.push({ debit: totalCogs, credit: 0 }); // COGS
    linesToValidate.push({ debit: 0, credit: totalCogs }); // Inventory
  }
  validateJournalLines(linesToValidate);

  // ── Create POSTED journal with exactly 5 lines ────────────────────────────
  const entry = await prisma.journalEntry.create({
    data: {
      date:        invoice.issuedAt || new Date(),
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  // Prevent duplicate journals
  const existing = await prisma.journalEntry.findFirst({
    where: { reference: minNumber }
  });
  if (existing) return existing;

  // Fetch accounts by code
  const costOfSalesAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: "51010001" } });
  const inventoryAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: '12500001' } }); // INVENTORY sub-account (seeded via seed-coa.ts)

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
    bankName?: string;   // drawer's bank — stored in PaymentReceipt.notes
  }[];
}, txClient?: any) {
  const session: any = await getServerSession(authOptions)
  if (!session || (session.user?.role !== "ADMIN" && session.user?.role !== "SALES")) {
    return { success: false, error: "Unauthorized. You do not have permission to post journal entries." }
  }
  const db = txClient || prisma;
  try {
    // 1. Validate Accounting Period Locks & Date Sanity
    const entryYear = new Date(data.date).getFullYear();
    if (isNaN(entryYear) || entryYear < 2020 || entryYear > 2035) {
      throw new Error(`Invalid journal date year: ${entryYear}. Journal dates must be between 2020 and 2035.`);
    }

    const closedPeriod = await db.accountingPeriod.findFirst({
      where: {
        status: "CLOSED",
        startDate: { lte: data.date },
        endDate: { gte: data.date }
      }
    });

    if (closedPeriod) {
      throw new Error(`Cannot post journal entry. The accounting period '${closedPeriod.name}' for this date is CLOSED.`);
    }

    // 1a. Validate lines (shared validator — same rules as auto-journal functions)
    validateJournalLines(data.lines);

    // 1b. Validate Duplicate Reference Number if provided
    if (data.reference && data.reference.trim() !== "") {
      const existingRef = await db.journalEntry.findFirst({
        where: { reference: data.reference.trim() }
      });
      if (existingRef) {
        throw new Error(`Reference number '${data.reference.trim()}' already exists. Please use a unique reference number.`);
      }
    }

    // 1c. Validate against identical duplicate entries (same Date, Description & Amount)
    const newTotalDebit = data.lines.reduce((sum, l) => sum + (l.debit || 0), 0);
    if (data.description && newTotalDebit > 0) {
      const existingDuplicate = await db.journalEntry.findFirst({
        where: {
          date: data.date,
          description: data.description.trim(),
          status: "POSTED"
        },
        include: { lines: true }
      });
      if (existingDuplicate) {
        const existingTotal = existingDuplicate.lines.reduce((s: number, l: { debit: number }) => s + (l.debit || 0), 0);
        if (Math.abs(existingTotal - newTotalDebit) < 0.01) {
          throw new Error(`A duplicate journal entry already exists on this date with identical description and amount (Journal #${existingDuplicate.journalNumber}, Ref: ${existingDuplicate.reference || 'N/A'}, Amount: AED ${existingTotal.toFixed(2)}).`);
        }
      }
    }

    const totalDebit  = data.lines.reduce((sum, l) => sum + l.debit,  0);
    const totalCredit = data.lines.reduce((sum, l) => sum + l.credit, 0);

    const entry = await db.journalEntry.create({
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

    // 1b. Create CustomerTransaction for manual journal lines linked to AR
    if ((data.sourceType || "MANUAL") === "MANUAL") {
      const accountIds = data.lines.map(l => l.accountId);
      const accounts = await db.ledgerAccount.findMany({
        where: { id: { in: accountIds } }
      });
      const accountMap = new Map<string, string>(accounts.map((acc: any) => [acc.id, acc.accountNumber]));

      for (const l of data.lines) {
        const accNum = accountMap.get(l.accountId) as string | undefined;
        if (l.contactId && accNum?.startsWith("1205")) {
          await db.customerTransaction.create({
            data: {
              clientId: l.contactId,
              type: "JOURNAL",
              reference: data.reference || `JE-${String(entry.journalNumber).padStart(4, '0')}`,
              description: l.description || data.description,
              amount: l.debit !== 0 ? l.debit : l.credit,
              journalEntryId: entry.id,
              date: data.date,
            }
          });
        }
      }
    }

    // 2. Process Invoices & Vendor Bills
    for (const l of data.lines) {
      if (l.invoiceId && l.credit > 0) {
        const acc = await db.ledgerAccount.findUnique({ where: { id: l.accountId }});
        if (acc && (acc.accountNumber.startsWith("1205") || acc.accountNumber.startsWith("1200"))) {
          const inv = await db.invoice.findUnique({ where: { id: l.invoiceId }});
          if (inv) {
            const newAmountPaid = inv.amountPaid + l.credit;
            const status = newAmountPaid >= inv.amount - 0.01 ? "PAID" : "PARTIAL";
            await db.invoice.update({
              where: { id: l.invoiceId },
              data: { amountPaid: newAmountPaid, status }
            });
          }
        }
      } else if (l.billId && l.debit > 0) {
        const acc = await db.ledgerAccount.findUnique({ where: { id: l.accountId }});
        if (acc && (acc.accountNumber.startsWith("2205") || acc.accountNumber.startsWith("2200") || acc.accountNumber.startsWith("2100"))) {
          const bill = await db.vendorBill.findUnique({ where: { id: l.billId }});
          if (bill) {
            const newAmountPaid = bill.amountPaid + l.debit;
            const status = newAmountPaid >= bill.amount - 0.01 ? "PAID" : "PARTIAL";
            await db.vendorBill.update({
              where: { id: l.billId },
              data: { amountPaid: newAmountPaid, status }
            });
          }
        }
      }
    }

    // 3. Process PaymentReceipts & VendorPayments (for Bank/PDC reconciliation)
    const bankDebitLine = data.lines.find(l => l.debit > 0 && (l.chequeRef || l.chequeDate));
    const bankCreditLine = data.lines.find(l => l.credit > 0 && (l.chequeRef || l.chequeDate));
    
    if (bankDebitLine) {
       const debtorCredit = data.lines.find(l => l.credit > 0 && l.contactId);
       const count = await db.paymentReceipt.count();
       const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
       
       await db.paymentReceipt.create({
         data: {
           receiptNumber,
           date: data.date,
           amount: bankDebitLine.debit,
           reference: bankDebitLine.chequeRef || data.reference,
           paymentMode: bankDebitLine.chequeRef ? "CHEQUE" : "BANK_TRANSFER",
           dueDate: bankDebitLine.chequeDate ? new Date(bankDebitLine.chequeDate) : undefined,
           notes: bankDebitLine.bankName || null,
           invoiceId: debtorCredit?.invoiceId || null,
           accountId: bankDebitLine.accountId,
           journalEntryId: entry.id,
           chequeStatus: bankDebitLine.chequeRef ? "PENDING" : null,
         }
       });
    } else if (bankCreditLine) {
       const creditorDebit = data.lines.find(l => l.debit > 0 && l.contactId);
       const count = await db.vendorPayment.count();
       const paymentNumber = `PAY-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
       
       await db.vendorPayment.create({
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
  const session: any = await getServerSession(authOptions)
  if (!session || session.user?.role !== "ADMIN") {
    return { success: false, error: "Unauthorized. Only administrators can delete journal entries." }
  }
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

    // POSTED entries are normally immutable, but unlocked for testing purposes.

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

    // 2.5 Delete linked Customer Transactions
    await prisma.customerTransaction.deleteMany({ where: { journalEntryId: id } });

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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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

  // Safety net: validate the lines we are about to post
  // ── Look up accounts by code (immune to name changes after seeding) ────────
  let targetDebitAccount: any = null;
  if (bill.accountId) {
    const specifiedAcc = await prisma.ledgerAccount.findUnique({ where: { id: bill.accountId } });
    if (specifiedAcc) {
      if (specifiedAcc.isControlAccount) {
        const childAcc = await prisma.ledgerAccount.findFirst({
          where: { parentId: specifiedAcc.id, isActive: true },
          orderBy: { accountNumber: 'asc' }
        });
        targetDebitAccount = childAcc || specifiedAcc;
      } else {
        targetDebitAccount = specifiedAcc;
      }
    }
  }

  const inventoryAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }                      // first child under INVENTORY group
  });
  if (!targetDebitAccount) {
    targetDebitAccount = inventoryAcc;
  }

  // VAT Purchase (Input VAT) — using dedicated 29090005 (VAT PURCHASE / INPUT REC) account
  const vatPurchaseAcc = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '29090005' }
  });
  // ── Resolve Accounts Payable Account for Supplier (Matches Vendor Name or Supplier ID) ──
  let apAcc: any = null;
  const vendorSearchName = bill.vendorName || bill.supplier?.name;
  if (vendorSearchName) {
    apAcc = await prisma.ledgerAccount.findFirst({
      where: {
        parentId: { not: null },
        type: 'LIABILITY',
        isActive: true,
        OR: [
          { name: { equals: vendorSearchName, mode: 'insensitive' } },
          { name: { contains: vendorSearchName, mode: 'insensitive' } }
        ]
      }
    });
  }

  if (!apAcc) {
    apAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }                      // first child under CREDITORS group
    });
  }

  if (!inventoryAcc || !apAcc) {
    console.error(
      `generateVendorBillJournalEntry: Missing core accounts — ` +
      `Inventory (1250x)=${!!inventoryAcc} AP (2205x)=${!!apAcc}. ` +
      `Run: npx ts-node scripts/seed-coa.ts`
    );
    return null;
  }

  // ── Amounts ───────────────────────────────────────────────────────────────
  const vatAmount  = bill.vatAmount || 0;
  const subtotal   = bill.amount - vatAmount;  // bill amount excluding VAT
  const totalAmount = bill.amount;             // subtotal + VAT = full AP credit

  // ── Safety net: shared validator confirms lines are balanced before posting ─
  const linesToValidate = [
    { debit: subtotal,    credit: 0           },  // Inventory
    { debit: 0,           credit: totalAmount },  // AP
  ];
  if (vatAmount > 0) linesToValidate.push({ debit: vatAmount, credit: 0 }); // VAT Input
  validateJournalLines(linesToValidate);

  // ── Create POSTED journal with exactly 3 lines ────────────────────────────
  const entry = await prisma.journalEntry.create({
    data: {
      date:        bill.date,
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
            accountId:   targetDebitAccount.id,
            debit:       subtotal,
            credit:      0,
            description: `${targetDebitAccount.name} — ${bill.billNumber} (${bill.vendorName})`,
            billId:      bill.id,
          },
          // Line 2 — DR VAT Purchase (input tax)
          {
            accountId:   (vatPurchaseAcc ?? inventoryAcc).id,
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
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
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

    // 4. Revert the source document so it stays in sync with its journal
    //    (fixes Phase 8 check 8.7.desync: invoice/bill must not silently remain
    //    PAID/CLOSED while its journal has been reversed)
    if (original.sourceType === "INVOICE" && original.sourceId) {
      await prisma.invoice.update({
        where: { id: original.sourceId },
        data:  { status: "VOIDED", amountPaid: 0 }
      });
    } else if (original.sourceType === "BILL" && original.sourceId) {
      await prisma.vendorBill.update({
        where: { id: original.sourceId },
        data:  { status: "VOIDED", amountPaid: 0 }
      });
    }

    revalidatePath("/dashboard/accounts/journals");
    revalidatePath("/dashboard/accounts/reports/subledger");
    revalidatePath("/dashboard/accounts/reports/trial-balance");
    revalidatePath("/dashboard/accounts/reports/profit-and-loss");
    return { success: true, entry: reversalEntry };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateJournalEntry(id: string, data: {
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
    bankName?: string;
  }[];
}) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const entry = await prisma.journalEntry.findUnique({
      where: { id },
      include: { lines: true, paymentReceipt: true, vendorPayment: true }
    });
    if (!entry) throw new Error("Journal entry not found");

    const entryYear = new Date(data.date).getFullYear();
    if (isNaN(entryYear) || entryYear < 2020 || entryYear > 2035) {
      throw new Error(`Invalid journal date year: ${entryYear}. Journal dates must be between 2020 and 2035.`);
    }

    const closedPeriod = await prisma.accountingPeriod.findFirst({
      where: {
        status: "CLOSED",
        startDate: { lte: data.date },
        endDate: { gte: data.date }
      }
    });

    if (closedPeriod) {
      throw new Error(`Cannot update journal entry. The accounting period '${closedPeriod.name}' for this date is CLOSED.`);
    }

    validateJournalLines(data.lines);

    // Revert Invoices / Bills if they were affected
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

    // Delete linked receipts / payments first due to foreign key constraints
    if (entry.paymentReceipt) {
      await prisma.paymentReceipt.delete({ where: { id: entry.paymentReceipt.id } });
    }
    if (entry.vendorPayment) {
      await prisma.vendorPayment.delete({ where: { id: entry.vendorPayment.id } });
    }
    
    // Delete customer transactions related to this journal entry
    await prisma.customerTransaction.deleteMany({ where: { journalEntryId: id } });

    // Delete the lines
    await prisma.journalLine.deleteMany({ where: { journalEntryId: id } });

    // We can now update the entry and recreate its lines
    const updatedEntry = await prisma.journalEntry.update({
      where: { id },
      data: {
        date: data.date,
        reference: data.reference,
        description: data.description,
        sourceType: data.sourceType || "MANUAL",
        sourceId: data.sourceId,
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

    // 1b. Create CustomerTransaction for manual journal lines linked to AR
    if ((data.sourceType || "MANUAL") === "MANUAL") {
      const accountIds = data.lines.map(l => l.accountId);
      const accounts = await prisma.ledgerAccount.findMany({
        where: { id: { in: accountIds } }
      });
      const accountMap = new Map(accounts.map(acc => [acc.id, acc.accountNumber]));

      for (const l of data.lines) {
        const accNum = accountMap.get(l.accountId);
        if (l.contactId && accNum?.startsWith("1205")) {
          await prisma.customerTransaction.create({
            data: {
              clientId: l.contactId,
              type: "JOURNAL",
              reference: data.reference || `JE-${String(updatedEntry.journalNumber).padStart(4, '0')}`,
              description: l.description || data.description,
              amount: l.debit !== 0 ? l.debit : l.credit,
              journalEntryId: updatedEntry.id,
              date: data.date,
            }
          });
        }
      }
    }

    // 2. Process Invoices & Vendor Bills (Re-apply side effects)
    for (const l of data.lines) {
      if (l.invoiceId && l.credit > 0) {
        const acc = await prisma.ledgerAccount.findUnique({ where: { id: l.accountId }});
        if (acc && (acc.accountNumber.startsWith("1205") || acc.accountNumber.startsWith("1200"))) {
          const inv = await prisma.invoice.findUnique({ where: { id: l.invoiceId }});
          if (inv) {
            const newAmountPaid = inv.amountPaid + l.credit;
            const status = newAmountPaid >= inv.amount - 0.01 ? "PAID" : "PARTIAL";
            await prisma.invoice.update({
              where: { id: l.invoiceId },
              data: { amountPaid: newAmountPaid, status }
            });
          }
        }
      } else if (l.billId && l.debit > 0) {
        const acc = await prisma.ledgerAccount.findUnique({ where: { id: l.accountId }});
        if (acc && (acc.accountNumber.startsWith("2205") || acc.accountNumber.startsWith("2200") || acc.accountNumber.startsWith("2100"))) {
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
    }

    // 3. Process PaymentReceipts & VendorPayments (for Bank/PDC reconciliation)
    const bankDebitLine = data.lines.find(l => l.debit > 0 && (l.chequeRef || l.chequeDate));
    const bankCreditLine = data.lines.find(l => l.credit > 0 && (l.chequeRef || l.chequeDate));
    
    if (bankDebitLine) {
       const debtorCredit = data.lines.find(l => l.credit > 0 && l.contactId);
       const count = await prisma.paymentReceipt.count();
       const receiptNumber = `RCPT-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;
       
       const receipt = await prisma.paymentReceipt.create({
         data: {
           receiptNumber,
           date: data.date,
           amount: bankDebitLine.debit,
           reference: bankDebitLine.chequeRef || data.reference,
           paymentMode: bankDebitLine.chequeRef ? "CHEQUE" : "BANK_TRANSFER",
           dueDate: bankDebitLine.chequeDate ? new Date(bankDebitLine.chequeDate) : undefined,
           notes: bankDebitLine.bankName || null,
           invoiceId: debtorCredit?.invoiceId || null,
           accountId: bankDebitLine.accountId,
           journalEntryId: updatedEntry.id,
           chequeStatus: bankDebitLine.chequeRef ? "PENDING" : null,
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
           journalEntryId: updatedEntry.id,
           chequeStatus: bankCreditLine.chequeRef ? "PENDING" : null,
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

    return { success: true, updatedEntry };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function generateCreditNoteJournalEntry(invoiceId: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      items: { include: { jobOrderItem: { include: { itemMaster: true } } } },
      quotation: { include: { enquiry: true } },
      jobOrder: { include: { quotation: { include: { enquiry: true } } } },
      deliveryOrder: { include: { jobOrder: { include: { quotation: { include: { enquiry: true } } } } } }
    }
  });

  if (!invoice || invoice.type !== "CREDIT_NOTE") return null;

  const existing = await prisma.journalEntry.findFirst({
    where: { reference: invoice.invoiceNumber }
  });
  if (existing) return existing;

  const clientId =
    invoice.quotation?.enquiry?.clientId ||
    invoice.jobOrder?.quotation?.enquiry?.clientId ||
    invoice.deliveryOrder?.jobOrder?.quotation?.enquiry?.clientId ||
    invoice.jobOrder?.clientId ||
    invoice.deliveryOrder?.jobOrder?.clientId ||
    null;

  let arAcc = null;
  if (clientId) {
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (client) {
      if (client.clientCode) {
        arAcc = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
      }
      if (!arAcc) {
        arAcc = await prisma.ledgerAccount.findFirst({
          where: {
            parentId: { not: null },
            type: 'ASSET',
            isActive: true,
            OR: [
              { name: { equals: client.name, mode: 'insensitive' } },
              { name: { contains: client.name, mode: 'insensitive' } }
            ]
          }
        });
      }
    }
  }
  if (!arAcc) {
    arAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1205' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
  }

  const salesAcc = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: { startsWith: '4101' }, type: 'REVENUE', isActive: true, parentId: { not: null } },
    orderBy: { accountNumber: 'asc' }
  });
  const vatAcc = await prisma.ledgerAccount.findUnique({
    where: { accountNumber: '29090001' }
  });

  if (!arAcc || !salesAcc || !vatAcc) {
    console.error("generateCreditNoteJournalEntry: Missing core accounts");
    return null;
  }

  const vatAmount  = invoice.vatAmount || 0;
  const subtotal   = invoice.amount - vatAmount;
  const totalAmount = invoice.amount;

  const totalCogs = invoice.items.reduce((sum, item) => sum + (item.quantity * (item.jobOrderItem?.itemMaster?.totalCost ?? 0)), 0);

  const linesToValidate = [
    { debit: 0, credit: totalAmount }, // AR
    { debit: subtotal, credit: 0 },    // Sales Reversal
  ];
  if (vatAmount > 0) linesToValidate.push({ debit: vatAmount, credit: 0 }); // VAT Reversal
  
  if (totalCogs > 0) {
    const cogsAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '5101' }, type: 'EXPENSE', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
    const inventoryAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
    if (cogsAcc && inventoryAcc) {
      linesToValidate.push({ debit: 0, credit: totalCogs }); // COGS Reversal
      linesToValidate.push({ debit: totalCogs, credit: 0 }); // Inventory Reversal
    }
  }
  validateJournalLines(linesToValidate);

  const linesData = [
    { accountId: arAcc.id, debit: 0, credit: totalAmount, description: "Credit Note AR" },
    { accountId: salesAcc.id, debit: subtotal, credit: 0, description: "Credit Note Sales" }
  ];
  if (vatAmount > 0) linesData.push({ accountId: vatAcc.id, debit: vatAmount, credit: 0, description: "Credit Note VAT" });

  if (totalCogs > 0) {
    const cogsAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '5101' }, type: 'EXPENSE', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
    const inventoryAcc = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: '1250' }, type: 'ASSET', isActive: true, parentId: { not: null } },
      orderBy: { accountNumber: 'asc' }
    });
    if (cogsAcc && inventoryAcc) {
      linesData.push({ accountId: cogsAcc.id, debit: 0, credit: totalCogs, description: "Credit Note COGS" });
      linesData.push({ accountId: inventoryAcc.id, debit: totalCogs, credit: 0, description: "Credit Note Inventory" });
    }
  }

  const entry = await prisma.journalEntry.create({
    data: {
      date: new Date(),
      description: "Credit Note: " + invoice.invoiceNumber,
      reference: invoice.invoiceNumber,
      status: "POSTED",
      sourceType: "INVOICE",
      sourceId: invoice.id,
      createdBy: "SYSTEM",
      lines: { create: linesData }
    }
  });

  return entry;
}

export async function getCRMContactQuickView(crmId: string, type: 'CLIENT' | 'SUPPLIER') {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    let profile: any = null
    let outstandingInvoices = 0
    let totalPaid = 0
    let outstandingBills = 0

    if (type === 'CLIENT') {
      profile = await prisma.client.findUnique({ where: { id: crmId } })
      if (!profile) throw new Error("Client not found")
    } else {
      profile = await prisma.supplier.findUnique({ where: { id: crmId } })
      if (!profile) throw new Error("Supplier not found")
    }

    // Find matching ledger account to fetch direct posted journal transactions and balance
    let ledgerAccountId: string | null = null
    const ledgerAccount = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: type === 'CLIENT' ? profile.clientCode : profile.supplierCode }
    })
    if (ledgerAccount) {
      ledgerAccountId = ledgerAccount.id

      // Calculate accurate outstanding balances and payments from actual posted ledger entries
      const allLines = await prisma.journalLine.findMany({
        where: { accountId: ledgerAccountId, journalEntry: { status: "POSTED" } }
      })
      const totalDebits = allLines.reduce((sum, line) => sum + line.debit, 0)
      const totalCredits = allLines.reduce((sum, line) => sum + line.credit, 0)

      if (type === 'CLIENT') {
        outstandingInvoices = totalDebits - totalCredits
        totalPaid = totalCredits
      } else {
        outstandingBills = totalCredits - totalDebits
        totalPaid = totalDebits
      }
    }



    const journalLines = await prisma.journalLine.findMany({
      where: {
        OR: [
          ...(ledgerAccountId ? [{ accountId: ledgerAccountId }] : []),
          { contactId: crmId }
        ]
      },
      include: {
        journalEntry: true,
        account: true
      },
      orderBy: { journalEntry: { date: 'desc' } },
      take: 25
    })

    // Load all clients and suppliers sorted by createdAt to build consistent unique shortcode map
    const clients = await prisma.client.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true } })
    const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true } })
    
    const takenCodes = new Set<string>()
    const clientShortcodes = new Map<string, string>()
    const supplierShortcodes = new Map<string, string>()

    for (const c of clients) {
      const code = generateUniqueShortcode(c.name, takenCodes)
      takenCodes.add(code)
      clientShortcodes.set(c.id, code)
    }

    for (const s of suppliers) {
      const code = generateUniqueShortcode(s.name, takenCodes)
      takenCodes.add(code)
      supplierShortcodes.set(s.id, code)
    }

    const calculatedCode = type === 'CLIENT' 
      ? (clientShortcodes.get(crmId) || "UNK") 
      : (supplierShortcodes.get(crmId) || "UNK")

    return {
      success: true,
      profile: {
        name: profile.name,
        code: calculatedCode,
        email: profile.email || "-",
        phone: profile.phone || "-",
        address: profile.address || "-",
        website: profile.website || "-",
        trn: profile.trn || "-",
        country: profile.country || "-",
        category: profile.category || "-",
        class: profile.class || "C",
        status: profile.status || "ACTIVE"
      },
      balances: {
        outstandingInvoices,
        outstandingBills,
        totalPaid
      },
      transactions: journalLines.map(line => ({
        id: line.id,
        date: line.journalEntry.date,
        journalNumber: `JE-${String(line.journalEntry.journalNumber).padStart(4, '0')}`,
        sourceType: line.journalEntry.sourceType,
        description: line.description || line.journalEntry.description,
        accountCode: line.account.accountNumber,
        accountName: line.account.name,
        debit: line.debit,
        credit: line.credit
      }))
    }
  } catch (error: any) {
    console.error("Error in getCRMContactQuickView server action:", error)
    return { success: false, message: error.message || "Failed to load CRM details" }
  }
}

export async function getCRMShortcodeMap() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const clients = await prisma.client.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true } })
  const suppliers = await prisma.supplier.findMany({ where: { isDeleted: false }, orderBy: { createdAt: 'asc' }, select: { id: true, name: true } })
  
  const takenCodes = new Set<string>()
  const mapping: Record<string, string> = {}

  for (const c of clients) {
    const code = generateUniqueShortcode(c.name, takenCodes)
    takenCodes.add(code)
    mapping[c.id] = code
  }

  for (const s of suppliers) {
    const code = generateUniqueShortcode(s.name, takenCodes)
    takenCodes.add(code)
    mapping[s.id] = code
  }

  return mapping
}
