"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { getNextSequenceValue } from "@/lib/sequences"
import { createJournalEntry } from "./accounting"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getVendorBills() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  return await prisma.vendorBill.findMany({
    include: {
      account: { select: { name: true } },
      supplier: { select: { id: true, name: true } },
      items: true,
      payments: {
        include: { account: { select: { name: true, accountNumber: true } } },
        orderBy: { date: "desc" }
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
    orderBy: { date: "desc" }
  });
}

export async function createVendorBill(data: {
  vendorName: string;
  billNumber: string;
  date: Date;
  dueDate?: Date;
  amount: number;
  vatAmount: number;
  accountId: string;
  notes?: string;
  supplierId?: string;
  purchaseOrderId?: string;
  items: { description: string; quantity: number; unitPrice: number; total: number }[];
}) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  const existing = await prisma.vendorBill.findUnique({ where: { billNumber: data.billNumber } });
  if (existing) throw new Error(`Bill number ${data.billNumber} already exists`);

  if (data.purchaseOrderId) {
    const po = await prisma.purchaseOrder.findUnique({ where: { id: data.purchaseOrderId } });
    if (!po) throw new Error("Purchase Order not found");
    if (po.controlStatus !== "APPROVED") {
      throw new Error("Only APPROVED Purchase Orders can be converted to Vendor Bills");
    }
    if (po.vendorBillId) {
      throw new Error("This Purchase Order has already been converted to a Vendor Bill");
    }
  }

  const bill = await prisma.vendorBill.create({
    data: {
      vendorName: data.vendorName,
      billNumber: data.billNumber,
      date: data.date,
      dueDate: data.dueDate,
      amount: data.amount,
      vatAmount: data.vatAmount,
      accountId: data.accountId,
      supplierId: data.supplierId || null,
      notes: data.notes,
      status: "OPEN",
      items: { create: data.items }
    }
  });

  if (data.purchaseOrderId) {
    await prisma.purchaseOrder.update({
      where: { id: data.purchaseOrderId },
      data: {
        vendorBillId: bill.id,
        controlStatus: "BILLED"
      }
    });
  }

  const { generateVendorBillJournalEntry } = await import("@/app/actions/accounting");
  await generateVendorBillJournalEntry(bill.id);

  revalidatePath("/dashboard/accounts/vendor-bills");
  revalidatePath("/dashboard/accounts/journals");
  revalidatePath("/dashboard/procurement");
  if (data.purchaseOrderId) {
    revalidatePath(`/dashboard/procurement/${data.purchaseOrderId}`);
  }
  return { success: true, bill };
}

export async function getVendorPayments() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  return await prisma.vendorPayment.findMany({
    include: {
      bill: { select: { id: true, billNumber: true, vendorName: true } },
      account: { select: { name: true } },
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
    orderBy: { date: "desc" }
  });
}

export async function getVendorPaymentById(id: string) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  return await prisma.vendorPayment.findUnique({
    where: { id },
    include: {
      bill: {
        include: {
          supplier: true,
          items: true,
          purchaseOrder: true,
        }
      },
      account: {
        select: { id: true, name: true, accountNumber: true, subType: true }
      },
      journalEntry: {
        include: {
          lines: {
            include: {
              account: { select: { id: true, name: true, accountNumber: true } }
            }
          }
        }
      }
    }
  });
}

export async function signVendorPayment(id: string, data: {
  preparedBy?: string;
  preparedBySignature?: string;
  approvedBy?: string;
  approvedBySignature?: string;
}) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");
  const updated = await prisma.vendorPayment.update({
    where: { id },
    data: {
      ...(data.preparedBy !== undefined ? { preparedBy: data.preparedBy } : {}),
      ...(data.preparedBySignature !== undefined ? { preparedBySignature: data.preparedBySignature } : {}),
      ...(data.approvedBy !== undefined ? { approvedBy: data.approvedBy } : {}),
      ...(data.approvedBySignature !== undefined ? { approvedBySignature: data.approvedBySignature } : {}),
    }
  });
  revalidatePath("/dashboard/accounts/vendor-payments");
  return updated;
}

export async function recordVendorPayment(data: {
  billId: string;
  amount: number;
  date: Date;
  accountId: string;   // Bank / Cash account to pay FROM
  paymentMode: string;
  bankName?: string;
  reference?: string;
  purpose?: string;
  supplierInvoiceNo?: string;
  dueDate?: Date;
  notes?: string;
  preparedBy?: string;
  preparedBySignature?: string;
  approvedBy?: string;
  approvedBySignature?: string;
}) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return { success: false, error: "Unauthorized" };
    const bill = await prisma.vendorBill.findUnique({
      where:   { id: data.billId },
      include: { supplier: true }
    });
    if (!bill) return { success: false, error: "Vendor Bill not found" };

    const bankAccount = await prisma.ledgerAccount.findUnique({ where: { id: data.accountId } });
    if (!bankAccount) return { success: false, error: "Bank / Cash account not found" };

    // ── Dynamic Supplier AP account resolution (Matches exact Supplier) ────────
    let apAccount: any = null;
    const vendorSearchName = bill.vendorName || bill.supplier?.name;
    if (vendorSearchName) {
      apAccount = await prisma.ledgerAccount.findFirst({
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

    if (!apAccount && bill.supplier?.supplierCode) {
      apAccount = await prisma.ledgerAccount.findUnique({
        where: { accountNumber: bill.supplier.supplierCode }
      });
    }

    if (!apAccount) {
      apAccount = await prisma.ledgerAccount.findFirst({
        where: { accountNumber: { startsWith: '2100' }, type: 'LIABILITY', isActive: true, parentId: { not: null } },
        orderBy: { accountNumber: 'asc' }
      });
    }
    if (!apAccount) return { success: false, error: "Accounts Payable account not found in Chart of Accounts." };

    // ── Double-entry: DR AP / CR Bank ─────────────────────────────────────────
    const journalResult = await createJournalEntry({
      date:        data.date,
      description: `Vendor Payment: ${bill.vendorName} — ${bill.billNumber}${data.reference ? " · " + data.reference : ""}`,
      reference:   data.reference ?? `VPAY-${bill.billNumber}`,
      sourceType:  "PAYMENT",
      sourceId:    bill.id,
      lines: [
        {
          accountId:   apAccount.id,     // DR Accounts Payable (clears the liability)
          debit:       data.amount,
          credit:      0,
          description: `AP cleared — ${bill.billNumber}`,
          contactId:   bill.supplierId ?? undefined,
          billId:      bill.id,
        },
        {
          accountId:   bankAccount.id,   // CR Bank / Cash
          debit:       0,
          credit:      data.amount,
          description: `Payment to ${bill.vendorName} — ${bill.billNumber}`,
          billId:      bill.id,
        },
      ]
    });

    if (!journalResult.success || !journalResult.entry) {
      return { success: false, error: journalResult.error || "Failed to create journal entry for vendor payment" };
    }

    // ── Bill status ────────────────────────────────────────────────────────────
    const newAmountPaid = bill.amountPaid + data.amount;
    const newStatus     = newAmountPaid >= bill.amount - 0.01 ? "PAID"
                        : newAmountPaid > 0                   ? "PARTIAL"
                        : bill.status;

    // ── Payment number ─────────────────────────────────────────────────────────
    const paymentNumber = await getNextSequenceValue("VENDOR_PAYMENT");

    // ── Save VendorPayment ─────────────────────────────────────────────────────
    const payment = await prisma.vendorPayment.create({
      data: {
        paymentNumber,
        date:                data.date,
        amount:              data.amount,
        reference:           data.reference,
        paymentMode:         data.paymentMode,
        bankName:            data.bankName,
        purpose:             data.purpose,
        dueDate:             data.dueDate,
        notes:               data.notes,
        preparedBy:          data.preparedBy,
        preparedBySignature: data.preparedBySignature,
        approvedBy:          data.approvedBy,
        approvedBySignature: data.approvedBySignature,
        supplierInvoiceNo:   data.supplierInvoiceNo,
        chequeStatus:        (data.paymentMode === "PDC" || data.paymentMode === "CHEQUE") ? "PENDING" : null,
        billId:              bill.id,
        accountId:           bankAccount.id,
        journalEntryId:      journalResult.entry.id,
      }
    });

    // ── Update bill ────────────────────────────────────────────────────────────
    await prisma.vendorBill.update({
      where: { id: bill.id },
      data:  { amountPaid: newAmountPaid, status: newStatus }
    });

    revalidatePath("/dashboard/accounts/vendor-payments");
    revalidatePath("/dashboard/accounts/vendor-bills");
    revalidatePath("/dashboard/accounts/journals");
    revalidatePath("/dashboard/accounts/reports/trial-balance");
    revalidatePath("/dashboard/accounts/reports/balance-sheet");
    revalidatePath("/dashboard/accounts/reports/vat-return");
    revalidatePath("/dashboard/accounts/reports/profit-and-loss");

    return { success: true, payment };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to record vendor payment" };
  }
}
