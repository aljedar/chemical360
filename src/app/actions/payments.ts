"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath as nextRevalidatePath } from "next/cache"
const revalidatePath = (path: string) => { try { nextRevalidatePath(path) } catch (e) {} }
import { getNextSequenceValue } from "@/lib/sequences"
import { createJournalEntry } from "./accounting"
import { requireAdmin } from "@/lib/auth";

export async function getPaymentReceipts() {
    await requireAdmin();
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

export async function getPaymentReceiptById(id: string) {
  await requireAdmin();
  return await prisma.paymentReceipt.findUnique({
    where: { id },
    include: {
      invoice: {
        include: {
          items: true,
          jobOrder: {
            include: {
              quotation: {
                include: {
                  enquiry: {
                    include: { client: true }
                  }
                }
              }
            }
          },
          quotation: {
            include: {
              enquiry: {
                include: { client: true }
              }
            }
          },
          deliveryOrder: {
            include: {
              jobOrder: {
                include: {
                  quotation: {
                    include: {
                      enquiry: {
                        include: { client: true }
                      }
                    }
                  }
                }
              }
            }
          }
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


export async function signPaymentReceipt(id: string, data: {
  preparedBy?: string;
  preparedBySignature?: string;
  approvedBy?: string;
  approvedBySignature?: string;
}) {
  await requireAdmin();
  const updated = await prisma.paymentReceipt.update({
    where: { id },
    data: {
      ...(data.preparedBy !== undefined ? { preparedBy: data.preparedBy } : {}),
      ...(data.preparedBySignature !== undefined ? { preparedBySignature: data.preparedBySignature } : {}),
      ...(data.approvedBy !== undefined ? { approvedBy: data.approvedBy } : {}),
      ...(data.approvedBySignature !== undefined ? { approvedBySignature: data.approvedBySignature } : {}),
    }
  });
  revalidatePath("/dashboard/accounts/payments-received");
  return updated;
}

export async function recordPaymentReceipt(data: {
  invoiceId: string;
  amount: number;
  date: Date;
  accountId: string; // The bank/cash account
  paymentMode: string;
  bankName?: string;
  reference?: string;
  purpose?: string;
  dueDate?: Date;
  notes?: string;
  preparedBy?: string;
  preparedBySignature?: string;
  approvedBy?: string;
  approvedBySignature?: string;
}) {
  try {
    await requireAdmin();
    // ── Fetch invoice with full client chain for CustomerTransaction ──────────
    const invoice = await prisma.invoice.findUnique({
      where: { id: data.invoiceId },
      include: {
        items: true,
        jobOrder: { include: { quotation: { include: { enquiry: true } } } },
        quotation: { include: { enquiry: true } },
        deliveryOrder: { include: { jobOrder: { include: { quotation: { include: { enquiry: true } } } } } }
      }
    });

    if (!invoice) return { success: false, error: "Invoice not found" };
    if (invoice.status === "PAID") return { success: false, error: "This invoice has already been fully paid. Cannot apply further payments." };

    // ── Resolve clientId from chain ───────────────────────────────────────────
    const clientId =
      invoice.jobOrder?.quotation?.enquiry?.clientId ||
      invoice.quotation?.enquiry?.clientId ||
      invoice.deliveryOrder?.jobOrder?.quotation?.enquiry?.clientId ||
      invoice.jobOrder?.clientId ||
      invoice.deliveryOrder?.jobOrder?.clientId ||
      null;

    const bankAccount = await prisma.ledgerAccount.findUnique({ where: { id: data.accountId } });
    if (!bankAccount) return { success: false, error: "Bank Account not found" };

    // ── AR account lookup by client (not hardcoded number) ─────────────────────
    let arAccount = null;
    if (clientId) {
      const client = await prisma.client.findUnique({ where: { id: clientId } });
      if (client && client.clientCode) {
        arAccount = await prisma.ledgerAccount.findUnique({ where: { accountNumber: client.clientCode } });
      }
    }
    if (!arAccount) {
      arAccount = await prisma.ledgerAccount.findFirst({
        where: { name: { contains: "Receivable", mode: "insensitive" }, isActive: true, isControlAccount: false }
      });
    }
    if (!arAccount) return { success: false, error: "Accounts Receivable account not found in Chart of Accounts. Please create one." };

    // ── 1. Create Double-Entry Journal ────────────────────────────────────────
    const journalDescription = `Payment Received: ${invoice.invoiceNumber}${data.reference ? ' — ' + data.reference : ''}`;

    const journalResult = await createJournalEntry({
      date:        data.date,
      description: journalDescription,
      reference:   data.reference ?? `RCPT-${invoice.invoiceNumber}`,
      sourceType:  "PAYMENT",
      sourceId:    invoice.id,
      lines: [
        {
          accountId:   bankAccount.id,       // DR Bank / Cash
          debit:       data.amount,
          credit:      0,
          description: `${data.paymentMode} — ${invoice.invoiceNumber}`,
          invoiceId:   invoice.id,
        },
        {
          accountId:   arAccount.id,         // CR Accounts Receivable
          debit:       0,
          credit:      data.amount,
          description: `AR cleared — ${invoice.invoiceNumber}`,
          invoiceId:   invoice.id,
          contactId:   clientId ?? undefined,
        }
      ]
    });

    if (!journalResult.success || !journalResult.entry) {
      return { success: false, error: journalResult.error || "Failed to create journal entry for payment" };
    }

    // ── 2. Compute new invoice status ─────────────────────────────────────────
    const newAmountPaid = invoice.amountPaid + data.amount;
    let newStatus = invoice.status;
    if (newAmountPaid >= invoice.amount - 0.01) {
      newStatus = "PAID";
    } else if (newAmountPaid > 0) {
      newStatus = "PARTIAL";
    }

    // ── 3. Generate Receipt Number ────────────────────────────────────────────
    const receiptNumber = await getNextSequenceValue("CUSTOMER_RECEIPT");

    // ── 4. Save Payment Receipt ───────────────────────────────────────────────
    const receipt = await prisma.paymentReceipt.create({
      data: {
        receiptNumber,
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
        invoiceId:           invoice.id,
        accountId:           bankAccount.id,
        journalEntryId:      journalResult.entry.id
      }
    });

    // ── 5. Update Invoice ─────────────────────────────────────────────────────
    await prisma.invoice.update({
      where: { id: invoice.id },
      data:  { amountPaid: newAmountPaid, status: newStatus }
    });

    // ── 6. CustomerTransaction for payment ───────────────────────────────────
    if (clientId) {
      await prisma.customerTransaction.create({
        data: {
          clientId,
          type:           "PAYMENT",
          reference:      receiptNumber,
          description:    `Payment received — ${invoice.invoiceNumber}`,
          amount:         data.amount,
          invoiceId:      invoice.id,
          paymentId:      receipt.id,
          journalEntryId: journalResult.entry.id,
          date:           data.date,
        }
      });
    }

    revalidatePath("/dashboard/accounts/payments-received");
    revalidatePath(`/dashboard/invoices/${invoice.id}`);
    revalidatePath("/dashboard/invoices");
    revalidatePath("/dashboard/accounts/reports/ar-aging");
    revalidatePath("/dashboard/accounts/reports/vat-return");
    revalidatePath("/dashboard/accounts/journals");
    revalidatePath("/dashboard/clients");

    return { success: true, receipt };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to record payment" };
  }
}
