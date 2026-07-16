"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { safeAction } from "@/lib/utils/error-handler"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { SUPPLIER_CATEGORIES } from "@/lib/constants/supplier-categories"

export async function generateSupplierCode(name: string): Promise<string> {
  const baseCode = name
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, 4)
    .toUpperCase()
    .padEnd(4, "X");
  
  let finalCode = baseCode;
  let counter = 1;
  let existing = await prisma.supplier.findFirst({
    where: { supplierCode: finalCode }
  });

  while (existing) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

    finalCode = `${baseCode}${counter}`;
    existing = await prisma.supplier.findFirst({
      where: { supplierCode: finalCode }
    });
    counter++;
  }

  return finalCode;
}

export async function createSupplierCandidate(data: {
  name: string
  country: string
  category: string
  phone?: string
  email?: string
  website?: string
  address?: string
  scopeOfWork?: string
  tags?: string
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const session = await getServerSession(authOptions)
    const supplierCode = await generateSupplierCode(data.name)
    const categoryInfo = SUPPLIER_CATEGORIES.find(c => c.label === data.category)
    const supplierClass = categoryInfo?.class || "C"

    const supplier = await prisma.supplier.create({
      data: {
        ...data,
        supplierCode,
        class: supplierClass,
        status: "PENDING_APPROVAL"
      }
    })

    await prisma.supplierAudit.create({
      data: {
        supplierId: supplier.id,
        action: "REGISTRATION",
        toStatus: "PENDING_APPROVAL",
        notes: "Initial registration as candidate",
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })

    // Auto-create Ledger Account under Accounts Payable (2100)
    const apParent = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: "2100" }
    })
    
    if (apParent) {
      const children = await prisma.ledgerAccount.findMany({
        where: { parentId: apParent.id },
        orderBy: { accountNumber: 'desc' }
      })

      const numericChildren = children.filter(c => /^\d+$/.test(c.accountNumber))
      let newAccountNumber = apParent.accountNumber + "0001"
      if (numericChildren.length > 0) {
        const lastCode = numericChildren[0].accountNumber
        const lastNum = parseInt(lastCode.slice(4))
        newAccountNumber = "2100" + String(lastNum + 1).padStart(4, '0')
      }

      const existingLedger = await prisma.ledgerAccount.findFirst({
        where: { accountNumber: newAccountNumber }
      })
      if (!existingLedger) {
        await prisma.ledgerAccount.create({
          data: {
            accountNumber: newAccountNumber,
            name: data.name,
            type: "LIABILITY",
            subType: "CURRENT_LIABILITY",
            isActive: true,
            parentId: apParent.id
          }
        })
      }
    }

    revalidatePath("/dashboard/suppliers")
    return supplier
  }, "Failed to register supplier candidate")
}

export async function getSuppliers(type: "APPROVED" | "CANDIDATE") {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  try {
    const statuses = type === "APPROVED"
      ? ["ACTIVE", "APPROVED", "ON_HOLD", "BLOCKED", "ON_TRIAL"]
      : ["PENDING_APPROVAL", "REJECTED"]

    return await prisma.supplier.findMany({
      where: {
        status: { in: statuses }
      },
      include: {
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      },
      orderBy: { createdAt: 'desc' }
    })
  } catch (error) {
    console.error("Error fetching suppliers:", error)
    return []
  }
}

export async function updateSupplierStatus(id: string, toStatus: string, notes: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const session = await getServerSession(authOptions)
    const current = await prisma.supplier.findUnique({ where: { id } })

    const supplier = await prisma.supplier.update({
      where: { id },
      data: { status: toStatus }
    })

    await prisma.supplierAudit.create({
      data: {
        supplierId: id,
        action: "STATUS_CHANGE",
        fromStatus: current?.status,
        toStatus,
        notes,
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })

    revalidatePath("/dashboard/suppliers")
    return supplier
  }, "Failed to update supplier status")
}

export async function approveSupplier(id: string, auditReferenceNo: string, notes: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const session = await getServerSession(authOptions)
    const current = await prisma.supplier.findUnique({ where: { id } })

    const supplier = await prisma.supplier.update({
      where: { id },
      data: { 
        status: "ACTIVE",
        auditReferenceNo
      }
    })

    await prisma.supplierAudit.create({
      data: {
        supplierId: id,
        action: "APPROVAL",
        fromStatus: current?.status,
        toStatus: "ACTIVE",
        notes: `Approved with Ref: ${auditReferenceNo}. ${notes}`,
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })

    revalidatePath("/dashboard/suppliers")
    return supplier
  }, "Failed to approve supplier")
}

export async function deleteSupplier(id: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  return await safeAction(async () => {
    // Delete associated audit logs first (or prisma will handle if cascade is set)
    await prisma.supplierAudit.deleteMany({
      where: { supplierId: id }
    })

    const supplier = await prisma.supplier.delete({
      where: { id }
    })

    if (supplier?.supplierCode) {
      try {
        await prisma.ledgerAccount.delete({
          where: { accountNumber: supplier.supplierCode }
        })
      } catch (e) {
        try {
          await prisma.ledgerAccount.update({
            where: { accountNumber: supplier.supplierCode },
            data: { isActive: false }
          })
        } catch (updateErr) {
          console.error("Could not deactivate associated supplier ledger account", updateErr)
        }
      }
    }

    revalidatePath("/dashboard/suppliers")
    return supplier
  }, "Failed to delete supplier")
}

export async function getSupplierAuditHistory(supplierId: string) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  try {
    const logs = await prisma.supplierAudit.findMany({
      where: { supplierId },
      orderBy: { createdAt: 'desc' },
    });
    return logs;
  } catch (error) {
    console.error("Error fetching full audit history", error)
    return [];
  }
}

export async function updateSupplier(id: string, data: {
  name: string
  country: string
  category: string
  phone?: string
  email?: string
  website?: string
  address?: string
  scopeOfWork?: string
  tags?: string
  class?: string
}) {
  const sessionAuth = await getServerSession(authOptions);
  if (!sessionAuth) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const current = await prisma.supplier.findUnique({ where: { id } })
    if (!current) throw new Error("Supplier not found")

    const supplier = await prisma.supplier.update({
      where: { id },
      data: {
        name: data.name,
        country: data.country,
        category: data.category,
        phone: data.phone || null,
        email: data.email || null,
        website: data.website || null,
        address: data.address || null,
        scopeOfWork: data.scopeOfWork || null,
        tags: data.tags || null,
        class: data.class || current.class
      }
    })

    if (supplier.supplierCode) {
      await prisma.ledgerAccount.updateMany({
        where: { accountNumber: supplier.supplierCode },
        data: { name: supplier.name }
      })
    }

    revalidatePath("/dashboard/suppliers")
    return supplier
  }, "Failed to update supplier details")
}
