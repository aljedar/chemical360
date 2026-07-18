"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { generateUniqueShortcode } from "@/lib/shortcode"
import { getNextSequenceValue } from "@/lib/sequences"

const enquirySchema = z.object({
  clientId: z.string().min(1, "Please select a client"),
  description: z.string().min(10, "Description must be at least 10 characters"),
})



export async function createEnquiry(formData: FormData) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const rawData = {
      clientId: formData.get("clientId") as string,
      description: formData.get("description") as string,
    }
    
    const validatedData = enquirySchema.parse(rawData)
    
    const allClients = await prisma.client.findMany({ where: { isDeleted: false },
      orderBy: { createdAt: 'asc' },
      select: { id: true, name: true }
    })
    
    const takenCodes = new Set<string>()
    const clientShortcodes = new Map<string, string>()

    for (const c of allClients) {
      const code = generateUniqueShortcode(c.name, takenCodes)
      takenCodes.add(code)
      clientShortcodes.set(c.id, code)
    }

    const clientCode = clientShortcodes.get(validatedData.clientId) || "UNK"
    const enquiryNumber = await getNextSequenceValue("ENQUIRY")

    await prisma.enquiry.create({
      data: {
        clientId: validatedData.clientId,
        description: validatedData.description,
        enquiryNumber,
        status: "NEW",
      }
    })
    
    revalidatePath("/dashboard/enquiries")
    revalidatePath("/dashboard")
    
    return { success: true }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return { success: false, errors: error.flatten().fieldErrors }
    }
    return { success: false, message: "Internal server error" }
  }
}

import { sendEmail, emailTemplates } from "@/lib/mail"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function updateEnquiryStatus(enquiryId: string, status: "APPROVED" | "REJECTED" | "UNDER_REVIEW", reviewNotes?: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const enquiry = await prisma.enquiry.update({
      where: { id: enquiryId },
      data: {
        status,
        reviewNotes,
      },
      include: { client: { select: { name: true, clientCode: true, country: true, email: true } } }
    })
    
    if (status === "APPROVED" && enquiry.client.email) {
      const template = emailTemplates.enquiryApproved(enquiry.enquiryNumber, enquiry.client.name)
      await sendEmail({
        to: enquiry.client.email,
        subject: template.subject,
        html: template.html,
      })
    }
    
    revalidatePath(`/dashboard/enquiries/${enquiryId}`)
    revalidatePath("/dashboard")
    
    return { success: true }
  } catch {
    return { success: false, message: "Failed to update status" }
  }
}

export async function handleEnquiryStatusAction(formData: FormData) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  const status = formData.get("status") as "APPROVED" | "REJECTED" | "UNDER_REVIEW"
  const notes = formData.get("notes") as string
  const id = formData.get("id") as string
  
  await updateEnquiryStatus(id, status, notes)
}

export async function closeEnquiry(enquiryId: string, remark: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: {
        isClosed: true,
        closeRemark: remark,
      }
    })
    revalidatePath(`/dashboard/enquiries/${enquiryId}`)
    revalidatePath("/dashboard/enquiries")
    return { success: true }
  } catch {
    return { success: false, message: "Failed to close enquiry" }
  }
}

export async function updateEnquiryDescription(enquiryId: string, description: string) {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    await prisma.enquiry.update({
      where: { id: enquiryId },
      data: {
        description,
        status: "NEW", // Reset status back to NEW for review
      }
    })
    revalidatePath(`/dashboard/enquiries/${enquiryId}`)
    revalidatePath("/dashboard/enquiries")
    return { success: true }
  } catch {
    return { success: false, message: "Failed to update description" }
  }
}
