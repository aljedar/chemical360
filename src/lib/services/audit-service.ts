import { prisma } from "@/lib/prisma"

export async function logActivity(params: {
  entityType: string
  entityId: string
  action: string
  previousState?: string
  newState?: string
  userId?: string
  userName?: string
  comments?: string
}) {
  try {
    const log = await prisma.auditLog.create({
      data: {
        entityType: params.entityType,
        entityId: params.entityId,
        action: params.action,
        previousState: params.previousState,
        newState: params.newState,
        userId: params.userId,
        userName: params.userName,
        comments: params.comments,
      },
    })
    return { success: true, log }
  } catch (error) {
    console.error("Failed to log activity:", error)
    return { success: false, error }
  }
}
