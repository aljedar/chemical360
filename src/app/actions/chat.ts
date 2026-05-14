"use server"

import { prisma } from "@/lib/prisma"
import { pusherServer } from "@/lib/pusher-server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function getRecentMessages(receiverId?: string) {
  try {
    const session: any = await getServerSession(authOptions)
    if (!session?.user?.id) return []

    const userId = session.user.id === "master-admin-id" ? "master-admin-id" : session.user.id

    const messages = await prisma.chatMessage.findMany({
      where: receiverId 
        ? {
            OR: [
              { senderId: userId, receiverId: receiverId },
              { senderId: receiverId, receiverId: userId }
            ]
          }
        : { receiverId: null }, // Team Chat
      include: { user: true },
      orderBy: { createdAt: "asc" },
      take: 100,
    })
    return messages
  } catch (error) {
    console.error("Failed to get messages:", error)
    return []
  }
}

export async function sendMessage(content: string, receiverId?: string) {
  try {
    const session: any = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return { success: false, error: "Unauthorized" }
    }

    // Get user details
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return { success: false, error: "User not found" }
    }

    // Save to DB
    const message = await prisma.chatMessage.create({
      data: {
        content,
        senderId: user.id,
        senderName: user.name || user.email.split("@")[0],
        receiverId: receiverId || null,
      },
      include: { user: true }
    })

    // Broadcast via Pusher
    // We broadcast to the same presence channel, but the client will filter based on receiverId
    await pusherServer.trigger("presence-team-chat", "new-message", message)

    return { success: true, message }
  } catch (error) {
    console.error("Failed to send message:", error)
    return { success: false, error: "Failed to send message" }
  }
}
