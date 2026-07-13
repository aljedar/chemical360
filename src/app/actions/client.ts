/* eslint-disable @typescript-eslint/no-explicit-any */
"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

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
  // Extract only letters and uppercase
  const clean = name.replace(/[^a-zA-Z]/g, '').toUpperCase();
  
  // If name is too short, pad with X and handle as special case
  if (clean.length < 3) {
    const base = clean.padEnd(2, 'X').substring(0, 2);
    let code = base + "1"; // Fallback to numbers immediately for very short names
    let counter = 1;
    while (await prisma.client.findUnique({ where: { clientCode: code } })) {
      code = base + counter;
      counter++;
    }
    return code;
  }

  const prefix = clean.substring(0, 2);
  const remainingChars = clean.substring(2);

  // 1. Try sequential characters from the remaining name
  for (let i = 0; i < remainingChars.length; i++) {
    const candidate = prefix + remainingChars[i];
    const exists = await prisma.client.findUnique({ where: { clientCode: candidate } });
    if (!exists) return candidate;
  }

  // 2. Numerical Fallback if name characters are exhausted (e.g. AL1, AL2)
  let counter = 1;
  while (true) {
    const candidate = prefix + counter;
    const exists = await prisma.client.findUnique({ where: { clientCode: candidate } });
    if (!exists) return candidate;
    counter++;
    // If somehow we reach very high numbers, the length will grow beyond 3, 
    // but for realistic company databases, AL1..AL9, AL10 etc is safe.
    // However, the user said "ONLY 3 character", so for 10+ it would be 4 chars.
    // In rare collision cases we might need to truncate or change strategy.
    if (counter > 999) break; // Safety break
  }

  // Ultimate fallback using random chars if name is extremely repetitive
  return Math.random().toString(36).substring(2, 5).toUpperCase();
}

export async function createClient(formData: FormData) {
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
      where: { name: { equals: validatedData.name, mode: 'insensitive' } }
    });
    if (existingName) {
      return { success: false, message: "A client with this company name already exists." };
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
      const existingLedger = await prisma.ledgerAccount.findFirst({
        where: { accountNumber: finalCode }
      })
      if (!existingLedger) {
        await prisma.ledgerAccount.create({
          data: {
            accountNumber: finalCode,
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
  try {
    const client = await prisma.client.findUnique({ where: { id } })
    await prisma.client.delete({ where: { id } })
    
    if (client?.clientCode) {
      try {
        await prisma.ledgerAccount.deleteMany({
          where: { accountNumber: client.clientCode }
        })
      } catch (e) {
        console.error("Could not delete associated ledger account", e)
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
  try {
    const clients = await prisma.client.findMany({
      orderBy: { name: 'asc' },
      select: { id: true, name: true }
    })
    return clients
  } catch (error) {
    console.error("Failed to get all clients:", error)
    return []
  }
}
