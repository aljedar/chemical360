"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { safeAction } from "@/lib/utils/error-handler"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { SUPPLIER_CATEGORIES } from "@/lib/constants/supplier-categories"

export async function generateSupplierCode(name: string): Promise<string> {
  const clean = name.replace(/[^a-zA-Z]/g, '').toUpperCase()
  if (clean.length < 4) return clean.padEnd(4, 'X')

  let code = clean.substring(0, 4)
  let index = 4
  
  while (await prisma.supplier.findUnique({ where: { supplierCode: code } })) {
    if (index >= clean.length) {
      // If we run out of letters, add numbers
      code = clean.substring(0, 3) + (index - 3).toString()
    } else {
      // Use the 5th letter, then 6th, etc.
      code = clean.substring(0, 3) + clean[index]
    }
    index++
    if (index > clean.length + 10) break // Safety
  }
  
  return code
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
      const existingLedger = await prisma.ledgerAccount.findFirst({
        where: { accountNumber: supplierCode }
      })
      if (!existingLedger) {
        await prisma.ledgerAccount.create({
          data: {
            accountNumber: supplierCode,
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
  return await safeAction(async () => {
    // Delete associated audit logs first (or prisma will handle if cascade is set)
    await prisma.supplierAudit.deleteMany({
      where: { supplierId: id }
    })

    const supplier = await prisma.supplier.delete({
      where: { id }
    })

    revalidatePath("/dashboard/suppliers")
    return supplier
  }, "Failed to delete supplier")
}

export async function getSupplierAuditHistory(supplierId: string) {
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
