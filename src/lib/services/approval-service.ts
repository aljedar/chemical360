import { prisma } from "@/lib/prisma"
import { logActivity } from "./audit-service"

export async function requestApproval(params: {
  entityType: string
  entityId: string
  requestedBy: string
  comments?: string
}) {
  const request = await prisma.approvalRequest.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      requestedBy: params.requestedBy,
      comments: params.comments,
      status: "PENDING",
    },
  })

  await logActivity({
    entityType: params.entityType,
    entityId: params.entityId,
    action: "APPROVAL_REQUESTED",
    newState: "PENDING_APPROVAL",
    userName: params.requestedBy,
    comments: params.comments,
  })

  return { success: true, request }
}

export async function processApproval(params: {
  requestId: string
  approvedBy: string
  userEmail: string
  userRole: string
  action: "APPROVE" | "REJECT"
  comments?: string
  signature?: string
}) {
  // Hardcoded security check as requested for Phase 1
  const isAuthorized = params.userRole === "ADMIN" || params.userEmail === "ricky@jsfgroups.com"
  
  if (!isAuthorized) {
    throw new Error("Unauthorized to process approvals")
  }

  const request = await prisma.approvalRequest.update({
    where: { id: params.requestId },
    data: {
      status: params.action === "APPROVE" ? "APPROVED" : "REJECTED",
      approvedBy: params.approvedBy,
      comments: params.comments,
      signature: params.signature,
    },
  })

  await logActivity({
    entityType: request.entityType,
    entityId: request.entityId,
    action: params.action === "APPROVE" ? "APPROVAL_GRANTED" : "APPROVAL_REJECTED",
    newState: params.action === "APPROVE" ? "APPROVED" : "REJECTED",
    userName: params.approvedBy,
    comments: params.comments,
  })

  return { success: true, request }
}
