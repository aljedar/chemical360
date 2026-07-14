"use server"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { generateUniqueShortcode } from "@/lib/shortcode"

const enquirySchema = z.object({
  clientId: z.string().min(1, "Please select a client"),
  description: z.string().min(10, "Description must be at least 10 characters"),
})

async function generateEnquiryNumber(clientCode: string) {
  const yearStr = new Date().getFullYear().toString().substring(2)
  const startOfYear = new Date(new Date().getFullYear(), 0, 1)
  
  const lastEnquiry = await prisma.enquiry.findFirst({
    where: {
      createdAt: { gte: startOfYear }
    },
    orderBy: {
      createdAt: 'desc'
    }
  })

  let nextNum = 1
  if (lastEnquiry && lastEnquiry.enquiryNumber.includes(`/${yearStr}/`)) {
    const parts = lastEnquiry.enquiryNumber.split("/")
    const lastNumStr = parts[parts.length - 1]
    if (lastNumStr && !isNaN(parseInt(lastNumStr, 10))) {
      nextNum = parseInt(lastNumStr, 10) + 1
    }
  }

  return `ENQ/${clientCode}/${yearStr}/${nextNum.toString().padStart(3, '0')}`
}

export async function createEnquiry(formData: FormData) {
  try {
    const rawData = {
      clientId: formData.get("clientId") as string,
      description: formData.get("description") as string,
    }
    
    const validatedData = enquirySchema.parse(rawData)
    
    const allClients = await prisma.client.findMany({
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
    let enquiryNumber = await generateEnquiryNumber(clientCode)
    let existing = await prisma.enquiry.findUnique({ where: { enquiryNumber } })
    let count = 1
    while (existing) {
       const parts = enquiryNumber.split("/")
       const lastNumStr = parts[parts.length - 1]
       const baseNum = parseInt(lastNumStr, 10) || 0
       parts[parts.length - 1] = (baseNum + count).toString().padStart(3, '0')
       enquiryNumber = parts.join("/")
       existing = await prisma.enquiry.findUnique({ where: { enquiryNumber } })
       count++
    }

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
