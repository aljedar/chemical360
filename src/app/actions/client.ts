"use server"
/* eslint-disable @typescript-eslint/no-explicit-any */

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

const clientSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  clientCode: z.string().nullish().or(z.literal("")),
  trn: z.string().nullish().or(z.literal("")),
  country: z.string().optional().or(z.literal("")),
  category: z.string().nullish().or(z.literal("")),
  email: z.string().nullish().or(z.literal("")).refine(
    (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
    { message: "Invalid email format" }
  ),
  phone: z.string().nullish().or(z.literal("")),
  website: z.string().nullish().or(z.literal("")),
  address: z.string().nullish().or(z.literal("")),
})

export async function generateUniqueCode(name: string): Promise<string> {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const baseCode = name
    .replace(/[^a-zA-Z]/g, "")
    .substring(0, 3)
    .toUpperCase()
    .padEnd(3, "X");
  
  let finalCode = baseCode;
  let counter = 1;
  let existing = await prisma.client.findFirst({
    where: { clientCode: finalCode, isDeleted: false }
  });

  while (existing) {
    finalCode = `${baseCode}${counter}`;
    existing = await prisma.client.findFirst({
      where: { clientCode: finalCode, isDeleted: false }
    });
    counter++;
  }

  return finalCode;
}

export async function createClient(formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")

  try {
    const rawData = {
      name: formData.get("name") as string,
      clientCode: formData.get("clientCode") as string,
      trn: formData.get("trn") as string,
      country: formData.get("country") as string,
      category: formData.get("category") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      website: formData.get("website") as string,
      address: formData.get("address") as string,
    }
    
    const validatedData = clientSchema.parse(rawData)

    const existingClient = await prisma.client.findFirst({
      where: { name: { equals: validatedData.name, mode: 'insensitive' } }
    });
    if (existingClient) {
      if (!existingClient.isDeleted) {
        return { success: false, message: "A client with this company name already exists." };
      }
      // If client was soft-deleted, restore & update it!
      let restoreCode = validatedData.clientCode || existingClient.clientCode
      if (!restoreCode) {
        restoreCode = await generateUniqueCode(validatedData.name)
      }
      await prisma.client.update({
        where: { id: existingClient.id },
        data: {
          isDeleted: false,
          name: validatedData.name,
          clientCode: restoreCode,
          trn: validatedData.trn || null,
          country: validatedData.country || null,
          category: validatedData.category || null,
          email: validatedData.email || null,
          phone: validatedData.phone || null,
          website: validatedData.website || null,
          address: validatedData.address || null,
        }
      });
      revalidatePath("/dashboard/clients")
      return { success: true, message: "Client reactivated and updated successfully" }
    }

    // Auto-generate Code if not provided
    let finalCode = validatedData.clientCode
    if (!finalCode) {
      finalCode = await generateUniqueCode(validatedData.name)
    }
    
    const client = await prisma.client.create({
      data: {
        name: validatedData.name,
        clientCode: finalCode,
        trn: validatedData.trn || null,
        country: validatedData.country || null,
        category: validatedData.category || null,
        email: validatedData.email || null,
        phone: validatedData.phone || null,
        website: validatedData.website || null,
        address: validatedData.address || null,
      },
      select: {
        id: true,
        name: true,
        clientCode: true
      }
    })
    
    // Auto-create Ledger Account under DEBTORS (1205)
    const arParent = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: "1205" }
    })
    
    if (arParent) {
      const children = await prisma.ledgerAccount.findMany({
        where: { parentId: arParent.id },
        orderBy: { accountNumber: 'desc' }
      })

      const numericChildren = children.filter(c => /^\d+$/.test(c.accountNumber))
      let newAccountNumber = arParent.accountNumber + "0001"
      if (numericChildren.length > 0) {
        const lastCode = numericChildren[0].accountNumber
        const lastNum = parseInt(lastCode.slice(arParent.accountNumber.length))
        newAccountNumber = arParent.accountNumber + String(lastNum + 1).padStart(4, '0')
      }

      const existingLedger = await prisma.ledgerAccount.findFirst({
        where: { accountNumber: newAccountNumber }
      })
      if (!existingLedger) {
        await prisma.ledgerAccount.create({
          data: {
            accountNumber: newAccountNumber,
            name: validatedData.name,
            type: "ASSET",
            subType: "CURRENT_ASSET",
            isActive: true,
            parentId: arParent.id
          }
        })
      }
    }
    
    revalidatePath("/dashboard/clients")
    revalidatePath("/dashboard")
    
    return { success: true, client }
  } catch (error: any) {
    console.error("Create client error:", error)
    
    // Catch Prisma unique constraint errors
    if (error.code === 'P2002') {
      const targets = error.meta?.target as string[] || [];
      if (targets.includes('email')) return { success: false, message: "A client with this email already exists." };
      if (targets.includes('clientCode')) return { success: false, message: "This Client ID is already in use. Please use a unique ID." };
      if (targets.includes('trn')) return { success: false, message: "This TRN number is already registered for another client." };
      return { success: false, message: "A client with similar unique details already exists." };
    }

    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    return { success: false, message: "An internal registry error occurred. Please try again." }
  }
}

export async function updateClient(id: string, formData: FormData) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")

  try {
    const rawData = {
      name: formData.get("name") as string,
      clientCode: formData.get("clientCode") as string,
      trn: formData.get("trn") as string,
      country: formData.get("country") as string,
      category: formData.get("category") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      website: formData.get("website") as string,
      address: formData.get("address") as string,
    }
    
    const validatedData = clientSchema.parse(rawData)

    const existingName = await prisma.client.findFirst({
      where: { 
        name: { equals: validatedData.name, mode: 'insensitive' },
        id: { not: id }
      }
    });
    if (existingName) {
      return { success: false, message: "A client with this company name already exists." };
    }

    await prisma.client.update({
      where: { id },
      data: {
        name: validatedData.name,
        clientCode: validatedData.clientCode || null,
        trn: validatedData.trn || null,
        country: validatedData.country || null,
        category: validatedData.category || null,
        email: validatedData.email || null,
        phone: validatedData.phone || null,
        website: validatedData.website || null,
        address: validatedData.address || null,
      },
      select: { id: true }
    })
    
    revalidatePath("/dashboard/clients")
    revalidatePath(`/dashboard/clients/${id}`)
    
    return { success: true }
  } catch (error: any) {
    if (error.code === 'P2002') {
      const targets = error.meta?.target as string[] || [];
      if (targets.includes('email')) return { success: false, message: "A client with this email already exists." };
      if (targets.includes('clientCode')) return { success: false, message: "This Client ID is already in use." };
      if (targets.includes('trn')) return { success: false, message: "This TRN number is already registered for another client." };
      return { success: false, message: "A client with similar unique details already exists." };
    }
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    return { success: false, message: "Internal server error" }
  }
}

export async function deleteClient(id: string) {
  const session = await getServerSession(authOptions)
  if (!session || (session.user as any).role !== "ADMIN") throw new Error("Unauthorized")

  try {
    const client = await prisma.client.update({
      where: { id },
      data: { isDeleted: true }
    })
    
    if (client?.clientCode) {
      try {
        await prisma.ledgerAccount.delete({
          where: { accountNumber: client.clientCode }
        })
      } catch (e) {
        try {
          await prisma.ledgerAccount.update({
            where: { accountNumber: client.clientCode },
            data: { isActive: false }
          })
        } catch (updateErr) {
          console.error("Could not deactivate associated ledger account", updateErr)
        }
      }
    }
    
    revalidatePath("/dashboard/clients")
    revalidatePath("/dashboard")
    return { success: true }
  } catch (error: any) {
    console.error("Delete client error:", error)
    if (error.code === 'P2003') {
      return { success: false, message: "Cannot delete: client has linked records (enquiries, invoices, etc.)." }
    }
    return { success: false, message: "Failed to delete client." }
  }
}

export async function getAllClients() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const clients = await prisma.client.findMany({
      where: { isDeleted: false },
      orderBy: { name: 'asc' },
      select: { id: true, name: true }
    })
    return clients
  } catch (error) {
    console.error("Failed to get all clients:", error)
    return []
  }
}
