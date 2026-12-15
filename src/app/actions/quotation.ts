"use server"
import { prisma } from "@/lib/prisma"
import { getNextSequenceValue } from "@/lib/sequences"
import { revalidatePath } from "next/cache"
import { sendEmail, emailTemplates } from "@/lib/mail"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export interface QuotationItem {
  id?: string
  itemCode: string
  name: string
  unit?: string
  unitPrice: number
  qty: number
}

export async function createQuotation(data: {
  enquiryId?: string
  clientId?: string
  baseQuotationId?: string
  status?: string
  currency?: string
  exchangeRate?: number
  vatRate?: number
  items: {
    itemCode: string
    name: string
    unit?: string
    unitPrice: number
    qty: number
  }[]
  preparedBy?: string
  preparedBySignature?: string
  approvedBySignature?: string
  paymentTerms?: string
  deliveryTerms?: string
  leadTime?: string
  validity?: string
  remarks?: string
}) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  try {
  let quotation;
  let retries = 3;
  while (retries > 0) {
    try {
      quotation = await prisma.$transaction(async (tx) => {
        let resolvedEnquiryId = data.enquiryId;
        if (!resolvedEnquiryId && data.clientId) {
          // Auto-generate an enquiry to link the quotation to the client
          const client = await tx.client.findUnique({ where: { id: data.clientId } });
          if (!client) throw new Error("Client not found");

          const lastEnq = await tx.enquiry.findFirst({ 
            where: { enquiryNumber: { startsWith: 'RCC/ENQ/' } },
            orderBy: { createdAt: 'desc' } 
          });
          let newNumber = "RCC/ENQ/001";
          if (lastEnq && lastEnq.enquiryNumber) {
            const parts = lastEnq.enquiryNumber.split("/");
            if (parts.length >= 3) {
                const num = parseInt(parts[2], 10);
                if (!isNaN(num)) {
                  newNumber = `RCC/ENQ/${String(num + 1).padStart(3, "0")}`;
                }
            }
          }
          // Extra safety to avoid conflicts
          let existing = await tx.enquiry.findUnique({ where: { enquiryNumber: newNumber } });
          let counter = 1;
          while (existing) {
            const parts = lastEnq?.enquiryNumber?.split("/") || [];
            const baseNum = parts.length >= 3 ? parseInt(parts[2], 10) : 0;
            newNumber = `RCC/ENQ/${String(baseNum + counter).padStart(3, "0")}`;
            existing = await tx.enquiry.findUnique({ where: { enquiryNumber: newNumber } });
            counter++;
          }
          const newEnquiry = await tx.enquiry.create({
            data: {
              clientId: data.clientId,
              enquiryNumber: newNumber,
              status: "APPROVED",
              description: "Auto-generated for Direct Quotation",
            }
          });
          resolvedEnquiryId = newEnquiry.id;
        }
        
        if (!resolvedEnquiryId) throw new Error("enquiryId or clientId is required");

        let quotationNumber: string | undefined = undefined;
        let version = 1;
        let initialStatus = data.preparedBySignature ? "AWAITING_APPROVAL" : (data.status || "DRAFT");

        if (data.baseQuotationId) {
          const baseQuote = await tx.quotation.findUnique({ where: { id: data.baseQuotationId } });
          if (baseQuote && baseQuote.quotationNumber) {
            if (!baseQuote.preparedBySignature && baseQuote.status === "DRAFT") {
              // EDIT IN PLACE (No revision bump)
              const updatedQuote = await tx.quotation.update({
                where: { id: baseQuote.id },
                data: {
                  enquiryId: resolvedEnquiryId,
                  status: initialStatus,
                  submittedBy: session?.user?.email,
                  preparedBy: data.preparedBy,
                  preparedBySignature: data.preparedBySignature,
                  approvedBySignature: data.approvedBySignature,
                  paymentTerms: data.paymentTerms,
                  deliveryTerms: data.deliveryTerms,
                  leadTime: data.leadTime,
                  validity: data.validity,
                  remarks: data.remarks,
                  updatedAt: new Date(),
                }
              });
              // Sync items
              await tx.quotationItem.deleteMany({ where: { quotationId: baseQuote.id } });
              await tx.quotationItem.createMany({
                data: data.items.map(item => ({
                  quotationId: baseQuote.id,
                  itemCode: item.itemCode,
                  name: item.name,
                  qty: item.qty,
                  unit: item.unit || "PCS",
                  unitPrice: item.unitPrice
                }))
              });
              
              await tx.auditLog.create({
                data: {
                  entityType: "QUOTATION",
                  entityId: baseQuote.id,
                  action: "EDIT_DRAFT",
                  newState: updatedQuote.status,
                  userId: session?.user?.id,
                  userName: session?.user?.name,
                  comments: "Draft edited in-place (no revision change)"
                }
              });
              
              return { success: true, id: baseQuote.id, enquiryId: resolvedEnquiryId };
            } else {
              // REVISE LOGIC (Bump revision)
              version = baseQuote.version + 1;
              const baseStr = baseQuote.quotationNumber.split(' REV')[0];
              quotationNumber = `${baseStr} REV${version - 1}`;
              initialStatus = data.preparedBySignature ? "AWAITING_APPROVAL" : "PENDING"; // Revisions default to PENDING
              
              // Also update the old quotation status if needed
              await tx.quotation.update({
                where: { id: baseQuote.id },
                data: { status: "MODIFIED", finalStatus: "PENDING" }
              });
            }
          }
        }

        if (!quotationNumber) {
          quotationNumber = await getNextSequenceValue("QUOTATION") + " REV0"
        }

        const quote = await tx.quotation.create({
          data: {
            enquiryId: resolvedEnquiryId,
            quotationNumber,
            version,
            status: initialStatus,
            submittedBy: session?.user?.email,
            preparedBy: data.preparedBy,
            preparedBySignature: data.preparedBySignature,
            approvedBySignature: data.approvedBySignature,
            paymentTerms: data.paymentTerms,
            deliveryTerms: data.deliveryTerms,
            leadTime: data.leadTime,
            validity: data.validity,
            currency: data.currency || "AED",
            exchangeRate: data.exchangeRate || 1.0,
            vatRate: data.vatRate !== undefined ? data.vatRate : 5.0,
            quotationItems: {
              create: data.items
            }
          },
          include: {
            enquiry: {
              include: { client: { select: { name: true, clientCode: true, country: true, email: true } } }
            },
            quotationItems: true
          }
        })

        await tx.auditLog.create({
          data: {
            entityType: "QUOTATION",
            entityId: quote.id,
            action: "CREATE",
            newState: quote.status,
            userId: session?.user?.id,
            userName: session?.user?.name,
            comments: "Initial quotation creation"
          }
        })

        for (const item of data.items) {
          if (item.itemCode) {
            const allItems = await tx.quotationItem.findMany({
              where: { itemCode: item.itemCode },
              select: { unitPrice: true }
            })
            const itemMasterRecord = await tx.itemMaster.findFirst({
              where: { itemCode: item.itemCode }
            })
            if (itemMasterRecord && allItems.length > 0) {
              const sum = allItems.reduce((acc, curr) => acc + curr.unitPrice, 0)
              const avg = sum / allItems.length
              await tx.itemMaster.update({
                where: { itemCode: item.itemCode },
                data: { sellingPrice: avg }
              })
            }
          }
        }

        return quote
      })
      break;
    } catch (error: any) {
      if (error.code === 'P2002' && (error.meta?.target?.includes('quotationNumber') || error.meta?.target?.includes('enquiryNumber'))) {
        retries--;
        if (retries === 0) throw new Error("Could not generate a unique document number due to high concurrency. Please try again.");
      } else {
        throw error;
      }
    }
  }

  revalidatePath(`/dashboard/quotations`)
  revalidatePath(`/dashboard/enquiries/${data.enquiryId}`)
  
  return quotation
  } catch (error: any) {
    console.error("CREATE QUOTATION ERROR:", error);
    throw error;
  }
}

export async function modifyQuotation(quotationId: string, items: QuotationItem[]) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  const oldQuotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { quotationItems: true }
  })

  if (!oldQuotation) throw new Error("Quotation not found")

  const newQuotation = await prisma.$transaction(async (tx) => {
    const newQuote = await tx.quotation.create({
      data: {
        enquiryId: oldQuotation.enquiryId,
        version: oldQuotation.version + 1,
        status: "DRAFT",
        finalStatus: "PENDING",
        submittedBy: session?.user?.email,
        preparedBySignature: null,
        approvedBy: null,
        approvedBySignature: null,
        quotationNumber: oldQuotation.quotationNumber ? `${oldQuotation.quotationNumber.split(' REV')[0]} REV${oldQuotation.version}` : undefined,
        quotationItems: {
          create: items.map(item => ({
            itemCode: item.itemCode,
            name: item.name,
            unit: item.unit,
            unitPrice: item.unitPrice,
            qty: item.qty
          }))
        }
      }
    })

    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "MODIFIED",
        finalStatus: "PENDING"
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: newQuote.id,
        action: "REVISE",
        newState: "DRAFT",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments: `Revised from version ${oldQuotation.version}`
      }
    })

    for (const item of items) {
      if (item.itemCode) {
        const allItems = await tx.quotationItem.findMany({
          where: { itemCode: item.itemCode },
          select: { unitPrice: true }
        })
        if (allItems.length > 0) {
          const sum = allItems.reduce((acc, curr) => acc + curr.unitPrice, 0)
          const avg = sum / allItems.length
          await tx.itemMaster.update({
            where: { itemCode: item.itemCode },
            data: { sellingPrice: avg }
          })
        }
      }
    }

    return newQuote
  })

  revalidatePath(`/dashboard/quotations`)
  return newQuotation
}

export async function signQuotationRevision(quotationId: string, signatureData: string, preparedBy?: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  
  await prisma.$transaction(async (tx) => {
    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "AWAITING_APPROVAL",
        preparedBySignature: signatureData,
        ...(preparedBy ? { preparedBy } : {})
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "SIGN_REVISION",
        previousState: "PENDING",
        newState: "AWAITING_APPROVAL",
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })
  })
  revalidatePath(`/dashboard/quotations/${quotationId}`)
  return { success: true }
}

export async function submitQuotationForApproval(quotationId: string, signatureData?: string, preparedBy?: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  
  await prisma.$transaction(async (tx) => {
    const quote = await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "AWAITING_APPROVAL",
        finalStatus: "PENDING",
        ...(signatureData ? { preparedBySignature: signatureData } : {}),
        ...(preparedBy ? { preparedBy } : {})
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "SUBMIT_FOR_APPROVAL",
        previousState: "DRAFT",
        newState: "AWAITING_APPROVAL",
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })
  })

  // Notify Management
  const admins = await prisma.user.findMany({ where: { role: "ADMIN" } })
  for (const admin of admins) {
    if (admin.email) {
      await sendEmail({
        to: admin.email,
        subject: `Quotation Approval Required: QUT-${quotationId.slice(0, 8).toUpperCase()}`,
        html: `<p>A new quotation requires your approval.</p><p><a href="${process.env.NEXTAUTH_URL}/dashboard/quotations/${quotationId}">View Quotation</a></p>`
      })
    }
  }

  // In a real app, notify management here
  revalidatePath(`/dashboard/quotations/${quotationId}`)
  return { success: true }
}

export async function approveQuotation(quotationId: string, comments?: string, authorizedName?: string, signatureData?: string) {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN" && session?.user?.email !== "ricky@jsfgroups.com") {
    throw new Error("Only Administrators can approve quotations")
  }
  
  const quotation = await prisma.$transaction(async (tx) => {
    // 1. Fetch full quotation to calculate totals and get client
    const fullQuotation = await tx.quotation.findUnique({
      where: { id: quotationId },
      include: { 
        enquiry: { include: { client: true } }, 
        quotationItems: true 
      }
    })
    
    if (!fullQuotation) throw new Error("Quotation not found")

    // 2. Update status
    const quote = await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "APPROVED",
        finalStatus: "PENDING",
        approvedBy: authorizedName || session?.user?.name || session?.user?.email,
        approvedBySignature: signatureData,
        approvalComments: comments 
      }
    })

    // 3. Log Approval Activity
    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "APPROVE",
        previousState: "AWAITING_APPROVAL",
        newState: "APPROVED",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments
      }
    })

    const totalQuotationPrice = fullQuotation.quotationItems.reduce((acc, item) => acc + (item.unitPrice * item.qty), 0)

    // 5. Auto-generate Proforma Invoice
    const invoiceNumber = await getNextSequenceValue("PROFORMA_INVOICE")
    const vatAmount = totalQuotationPrice * 0.05 // Assuming 5% standard VAT

    const invoice = await tx.invoice.create({
      data: {
        invoiceNumber: invoiceNumber,
        type: "PROFORMA",
        quotationId: quote.id,
        amount: totalQuotationPrice + vatAmount,
        vatAmount: vatAmount,
        status: "DRAFT",
        clientName: fullQuotation.enquiry.client.name,
        clientTrn: fullQuotation.enquiry.client.trn,
        clientAddress: fullQuotation.enquiry.client.address,
        clientEmail: fullQuotation.enquiry.client.email,
        clientPhone: fullQuotation.enquiry.client.phone,
        items: {
          create: fullQuotation.quotationItems.map(item => ({
            description: `${item.itemCode || ''} ${item.name}`.trim(),
            unitPrice: item.unitPrice,
            quantity: item.qty,
            unit: item.unit || "PCS",
            total: item.unitPrice * item.qty
          }))
        }
      },
    })

    await tx.auditLog.create({
      data: {
        entityType: "INVOICE",
        entityId: invoice.id,
        action: "AUTO_GENERATED",
        newState: "DRAFT",
        userName: "SYSTEM",
        comments: `Auto-generated Proforma Invoice from approved Quotation ${quote.quotationNumber || quote.id}`,
      }
    })

    return quote
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}

export async function rejectQuotation(quotationId: string, comments: string) {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    throw new Error("Only Administrators can reject quotations")
  }
  
  await prisma.$transaction(async (tx) => {
    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "REJECTED",
        finalStatus: "PENDING",
        approvalComments: comments 
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "REJECT",
        previousState: "AWAITING_APPROVAL",
        newState: "REJECTED",
        userId: session?.user?.id,
        userName: session?.user?.name,
        comments
      }
    })
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  return { success: true }
}

export async function sendQuotationToClient(quotationId: string, customCc?: string[]) {
  const session: any = await getServerSession(authOptions)
  if (!session) {
    return { success: false, message: "Unauthorized" }
  }
  
  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: {
      enquiry: { include: { client: { include: { contacts: true } } } },
      quotationItems: true
    }
  })

  if (!quotation) return { success: false, message: "Quotation not found" }

  const client = quotation.enquiry?.client
  const primaryContact = client?.contacts?.[0]
  const contactName = primaryContact?.name || client?.name || "Customer Contact"
  const recipientEmail = primaryContact?.email || client?.email

  if (!recipientEmail) {
    return { success: false, message: "No registered client email address found." }
  }

  const qtnNoRaw = quotation.quotationNumber || quotation.enquiry?.enquiryNumber || quotation.id.substring(0, 8).toUpperCase()
  const qtnNo = qtnNoRaw.split(/ REV/i)[0]
  const revision = quotation.version ? Math.max(0, quotation.version - 1) : 0

  const template = emailTemplates.quotationToClient({
    contactName,
    quotationNumber: qtnNo,
    revision
  })

  const finalCc = customCc && customCc.length > 0 ? customCc : template.defaultCc

  const mailRes = await sendEmail({
    to: recipientEmail,
    cc: finalCc,
    from: process.env.RESEND_FROM_EMAIL || 'Rockany Construction Chemicals <info@rockanyplus.com>',
    subject: template.subject,
    html: template.html,
  })

  if (!mailRes.success && !mailRes.mock) {
    return { success: false, message: "Failed to dispatch email to client." }
  }

  await prisma.$transaction(async (tx) => {
    await tx.quotation.update({
      where: { id: quotationId },
      data: { 
        status: "SENT",
        finalStatus: "SENT",
        sentAt: new Date()
      }
    })

    await tx.auditLog.create({
      data: {
        entityType: "QUOTATION",
        entityId: quotationId,
        action: "SEND_TO_CLIENT",
        previousState: quotation.status,
        newState: "SENT",
        userId: session?.user?.id,
        userName: session?.user?.name
      }
    })
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  revalidatePath(`/dashboard/quotations`)
  return { success: true }
}

export async function updateQuotationStatus(quotationId: string, status: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  await prisma.quotation.update({
    where: { id: quotationId },
    data: { 
      status,
      finalStatus: "PENDING"
    }
  })

  revalidatePath(`/dashboard/quotations/${quotationId}`)
  revalidatePath(`/dashboard/quotations`)
  return { success: true }
}
export async function updateQuotationFinalStatus(quotationId: string, finalStatus: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  await prisma.quotation.update({
    where: { id: quotationId },
    data: { finalStatus }
  })

  revalidatePath(`/dashboard/quotations`)
  return { success: true }
}

export async function updateQuotationClientResponse(quotationId: string, clientResponse: string, poNumber?: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const dataToUpdate: any = { clientResponse }
  if (poNumber !== undefined && poNumber.trim() !== '') {
    dataToUpdate.clientPurchaseOrder = poNumber.trim()
  }

  if (clientResponse !== "APPROVED") {
    const quotation = await prisma.quotation.findUnique({
      where: { id: quotationId },
      select: { finalStatus: true }
    })
    if (quotation?.finalStatus === "WON") {
      dataToUpdate.finalStatus = "SENT"
    }
  }

  await prisma.quotation.update({
    where: { id: quotationId },
    data: dataToUpdate
  })

  await prisma.auditLog.create({
    data: {
      entityType: "QUOTATION",
      entityId: quotationId,
      action: "UPDATE_RESPONSE",
      newState: `CLIENT_${clientResponse}`,
      userId: session?.user?.id,
      userName: session?.user?.name,
      comments: `Client response updated to ${clientResponse}${poNumber ? ' with PO: ' + poNumber : ''}`
    }
  })

  // Auto-generate Job Order if both conditions are met
  if (clientResponse === "APPROVED") {
    try {
      await createJobOrderFromQuotation(quotationId)
    } catch (error) {
      console.error("Auto-generate Job Order failed:", error)
    }
  }

  revalidatePath(`/dashboard/quotations`)
  revalidatePath(`/dashboard/quotations/${quotationId}`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}

export async function createJobOrderFromQuotation(quotationId: string, checkpoints?: string[]) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")

  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: {
      enquiry: {
        include: {
          client: true
        }
      }
    }
  })

  if (!quotation) throw new Error("Quotation not found")
  if (quotation.status !== "APPROVED") throw new Error("Quotation must be approved to create a job order")
  if (quotation.clientResponse !== "APPROVED") throw new Error("Quotation client response must be APPROVED to create a job order")

  // Auto-mark quotation as WON if not already
  if (quotation.finalStatus !== "WON") {
    await prisma.quotation.update({
      where: { id: quotationId },
      data: { finalStatus: "WON" }
    })
  }

  // Check if JO already exists
  const existingJo = await prisma.jobOrder.findFirst({
    where: { quotationId }
  })
  if (existingJo) throw new Error("Job order already exists for this quotation")

  let retries = 3
  while (retries > 0) {
    try {
      await prisma.$transaction(async (tx) => {
        let clientCode = quotation.enquiry.client.clientCode || "GEN"
        let counter = (await tx.jobOrder.count({ where: { clientId: quotation.enquiry.clientId } })) + 1
        let jobOrderNumber = `JO/${clientCode}/${counter.toString().padStart(3, '0')}`

        const jo = await tx.jobOrder.create({
          data: {
            jobOrderNumber,
            clientId: quotation.enquiry.clientId,
            quotationId: quotation.id,
            clientPurchaseOrder: quotation.clientPurchaseOrder,
            status: "OPEN",
            operations: JSON.stringify((checkpoints || []).map(cp => ({ name: cp, status: "PENDING" }))),
          }
        })

        const quoteItems = await tx.quotationItem.findMany({
          where: { quotationId }
        })

        if (quoteItems.length > 0) {
          for (const qi of quoteItems) {
            let itemMaster = await tx.itemMaster.findUnique({
              where: { itemCode: qi.itemCode }
            })

            if (!itemMaster) {
              itemMaster = await tx.itemMaster.create({
                data: {
                  itemCode: qi.itemCode,
                  description: qi.name + (qi.spec ? ` - ${qi.spec}` : ''),
                  sellingPrice: qi.unitPrice,
                  unit: qi.unit || "PCS",
                }
              })
            }

            await tx.jobOrderItem.create({
              data: {
                jobOrderId: jo.id,
                itemMasterId: itemMaster.id,
                quantity: qi.qty,
                unitPrice: qi.unitPrice,
                totalPrice: qi.unitPrice * qi.qty
              }
            })
          }

          const items = await tx.jobOrderItem.findMany({
            where: { jobOrderId: jo.id },
            include: { itemMaster: true }
          })
          
          const totalCost = items.reduce((sum, i) => sum + (i.itemMaster.totalCost * i.quantity), 0)
          const totalPriceSum = items.reduce((sum, i) => sum + i.totalPrice, 0)
          
          await tx.jobOrder.update({
            where: { id: jo.id },
            data: { 
              totalCost,
              totalPrice: totalPriceSum
            }
          })
        }

        await tx.auditLog.create({
          data: {
            entityType: "QUOTATION",
            entityId: quotationId,
            action: "CREATE_JOB_ORDER",
            newState: "JOB_ORDER_CREATED",
            userId: session?.user?.id,
            userName: session?.user?.name,
            comments: "Job order creation after client approval"
          }
        })
      })
      break; // Success
    } catch (error: any) {
      if (error.code === 'P2002' && error.meta?.target?.includes('jobOrderNumber')) {
        retries--;
        if (retries === 0) throw new Error("Could not generate Job Order number due to high concurrency. Please try again.");
      } else {
        throw error;
      }
    }
  }

  revalidatePath(`/dashboard/quotations`)
  revalidatePath(`/dashboard/job-orders`)
  return { success: true }
}

export async function deleteQuotation(id: string) {
  const session = await getServerSession(authOptions)
  if (!session) throw new Error("Unauthorized")

  try {
    await prisma.quotation.delete({
      where: { id }
    })
    revalidatePath("/dashboard/quotations")
    return { success: true }
  } catch (error: any) {
    console.error("Failed to delete quotation:", error)
    return { success: false, message: error instanceof Error ? error.message : "Failed to delete quotation" }
  }
}
