"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"

const enquirySchema = z.object({
  clientId: z.string().min(1, "Please select a client"),
  description: z.string().min(10, "Description must be at least 10 characters"),
})

async function generateEnquiryNumber() {
  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "")
  const prefix = `ENQ-${dateStr}`
  
  // Find the last enquiry for today to increment
  const lastEnquiry = await prisma.enquiry.findFirst({
    where: {
      enquiryNumber: {
        startsWith: prefix
      }
    },
    orderBy: {
      enquiryNumber: 'desc'
    }
  })

  let nextNum = 1
  if (lastEnquiry) {
    const lastNumStr = lastEnquiry.enquiryNumber.split("-").pop()
    if (lastNumStr) {
      nextNum = parseInt(lastNumStr, 10) + 1
    }
  }

  return `${prefix}-${nextNum.toString().padStart(3, '0')}`
}

export async function createEnquiry(formData: FormData) {
  try {
    const rawData = {
      clientId: formData.get("clientId") as string,
      description: formData.get("description") as string,
    }
    
    const validatedData = enquirySchema.parse(rawData)
    const enquiryNumber = await generateEnquiryNumber()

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

export async function updateEnquiryStatus(enquiryId: string, status: "APPROVED" | "REJECTED" | "UNDER_REVIEW", reviewNotes?: string) {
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
  const status = formData.get("status") as "APPROVED" | "REJECTED" | "UNDER_REVIEW"
  const notes = formData.get("notes") as string
  const id = formData.get("id") as string
  
  await updateEnquiryStatus(id, status, notes)
}
