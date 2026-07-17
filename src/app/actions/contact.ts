"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { generateUniqueCode } from "./client"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

const contactSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address").optional().or(z.literal("")),
  phone: z.string().optional().or(z.literal("")),
  designation: z.string().optional().or(z.literal("")),
  clientType: z.enum(["EXISTING", "NEW_LEAD"]),
  clientId: z.string().optional().or(z.literal("")),
  newCompanyName: z.string().optional().or(z.literal("")),
  address: z.string().optional().or(z.literal("")),
}).superRefine((data, ctx) => {
  if (data.clientType === "EXISTING" && !data.clientId) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Required field missing",
      path: ["clientId"]
    })
  }
  if (data.clientType === "NEW_LEAD" && !data.newCompanyName) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Required field missing",
      path: ["newCompanyName"]
    })
  }
})

export async function createContact(formData: FormData) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const rawData = {
      name: (formData.get("name") as string) || "",
      email: (formData.get("email") as string) || "",
      phone: (formData.get("phone") as string) || "",
      designation: (formData.get("designation") as string) || "",
      clientType: (formData.get("clientType") as string) || "EXISTING",
      clientId: (formData.get("clientId") as string) || "",
      newCompanyName: (formData.get("newCompanyName") as string) || "",
      address: (formData.get("address") as string) || "",
    }
    
    const validatedData = contactSchema.parse(rawData)

    const isExistingClient = validatedData.clientType === "EXISTING" && validatedData.clientId

    if (!isExistingClient && validatedData.newCompanyName) {
      const existingClient = await prisma.client.findFirst({
        where: { name: { equals: validatedData.newCompanyName, mode: 'insensitive' } }
      });
      if (existingClient) {
        return { success: false, message: "A client with this company name already exists. Please select them as an 'Existing Client' instead." };
      }
    }

    console.log("Creating contact...", {
       type: isExistingClient ? "CLIENT" : "LEAD",
       name: validatedData.name,
       company: isExistingClient ? "Existing" : validatedData.newCompanyName,
       clientId: isExistingClient ? validatedData.clientId : "none(lead)"
    })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {
      name: validatedData.name,
      email: validatedData.email || null,
      phone: validatedData.phone || null,
      designation: validatedData.designation || null,
      type: isExistingClient ? "CLIENT" : "LEAD",
      companyName: !isExistingClient ? validatedData.newCompanyName : null,
      address: validatedData.address || null,
    }

    if (isExistingClient) {
      data.client = {
        connect: { id: validatedData.clientId }
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contact = await (prisma as any).contact.create({ data })
    
    console.log("Successfully created contact:", contact.id)
    
    revalidatePath("/dashboard/contacts")
    if (isExistingClient) revalidatePath("/dashboard/clients")
    
    return { success: true, contact }
  } catch (error: unknown) {
    console.error("Create contact error:", error)
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    const message = error instanceof Error ? error.message : "Internal server error"
    return { success: false, message }
  }
}

export async function deleteContact(id: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    await prisma.contact.delete({ where: { id } })
    revalidatePath("/dashboard/contacts")
    return { success: true }
  } catch (error: unknown) {
    const err = error as { code?: string }
    console.error("Delete contact error:", error)
    if (err.code === 'P2003') {
      return { success: false, message: "Cannot delete: contact has linked records (enquiries, etc.)." }
    }
    return { success: false, message: "Error deleting contact" }
  }
}

// ── Fetch all LEAD contacts for the picker dialog ─────────────────────────────
export async function getLeadContacts() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const leads = await (prisma as any).contact.findMany({
      where: { type: "LEAD" },
      orderBy: { createdAt: "desc" },
    })
    return { success: true, leads }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch leads"
    return { success: false, message, leads: [] }
  }
}

// ── Convert a LEAD contact into a registered Client ──────────────────────────
export async function convertLeadToClient(contactId: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    // 1. Fetch the lead
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const contact = await (prisma as any).contact.findUnique({ where: { id: contactId } })
    if (!contact) return { success: false, message: "Contact not found" }
    if (contact.type !== "LEAD") return { success: false, message: "Contact is already a client" }

    // Use company name as primary, fallback to person name
    const targetName = contact.companyName || contact.name

    const existingName = await prisma.client.findFirst({
      where: { name: { equals: targetName, mode: 'insensitive' } }
    });
    if (existingName) {
      return { success: false, message: "A client with this company name already exists." };
    }

    // 2. Create a new Client record
    const clientCode = await generateUniqueCode(targetName)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const newClient = await (prisma as any).client.create({
      data: {
        name: targetName,
        clientCode,
        email: contact.email || null,
        phone: contact.phone || null,
        address: contact.address || null,
      }
    })

    // 3. Update all contacts with the same company name: link to new client, clear companyName, flip type
    if (contact.companyName) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (prisma as any).contact.updateMany({
        where: { type: "LEAD", companyName: contact.companyName },
        data: {
          type: "CLIENT",
          companyName: null,
          clientId: newClient.id
        }
      })
    } else {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (prisma as any).contact.update({
        where: { id: contactId },
        data: {
          type: "CLIENT",
          companyName: null,
          clientId: newClient.id
        }
      })
    }

    revalidatePath("/dashboard/clients")
    revalidatePath("/dashboard/contacts")

    return { success: true, client: newClient }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Conversion failed"
    return { success: false, message }
  }
}

export async function updateContact(id: string, formData: FormData) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const rawData = {
      name: (formData.get("name") as string) || "",
      email: (formData.get("email") as string) || "",
      phone: (formData.get("phone") as string) || "",
      designation: (formData.get("designation") as string) || "",
      clientType: (formData.get("clientType") as string) || "EXISTING",
      clientId: (formData.get("clientId") as string) || "",
      newCompanyName: (formData.get("newCompanyName") as string) || "",
      address: (formData.get("address") as string) || "",
    }
    
    const validatedData = contactSchema.parse(rawData)
    const isExistingClient = validatedData.clientType === "EXISTING" && validatedData.clientId

    if (!isExistingClient && validatedData.newCompanyName) {
      const existingClient = await prisma.client.findFirst({
        where: { name: { equals: validatedData.newCompanyName, mode: 'insensitive' } }
      });
      if (existingClient) {
        return { success: false, message: "A client with this company name already exists. Please select them as an 'Existing Client' instead." };
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const data: any = {
      name: validatedData.name,
      email: validatedData.email || null,
      phone: validatedData.phone || null,
      designation: validatedData.designation || null,
      type: isExistingClient ? "CLIENT" : "LEAD",
      companyName: !isExistingClient ? validatedData.newCompanyName : null,
      address: validatedData.address || null,
    }

    if (isExistingClient) {
      data.client = {
        connect: { id: validatedData.clientId }
      }
    } else {
      data.client = {
        disconnect: true
      }
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (prisma as any).contact.update({
      where: { id },
      data
    })
    
    revalidatePath("/dashboard/contacts")
    return { success: true }
  } catch (error: unknown) {
    console.error("Update contact error:", error)
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    const message = error instanceof Error ? error.message : "Internal server error"
    return { success: false, message }
  }
}
