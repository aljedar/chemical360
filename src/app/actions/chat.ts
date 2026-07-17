"use server"

import { prisma } from "@/lib/prisma"
import { pusherServer } from "@/lib/pusher-server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function getAllUsers() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      }
    })
    return users
  } catch (error) {
    console.error("Failed to get users:", error)
    return []
  }
}

export async function getRecentMessages(receiverId?: string) {
  try {
    const session: any = await getServerSession(authOptions)
    if (!session?.user?.id) return []

    const currentUserId = session.user.id

    const messages = await prisma.chatMessage.findMany({
      where: receiverId 
        ? {
            OR: [
              { senderId: currentUserId, receiverId: receiverId },
              { senderId: receiverId, receiverId: currentUserId }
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
    if (!session?.user?.id) {
      return { success: false, error: "Unauthorized" }
    }

    const currentUserId = session.user.id

    // Get sender details
    const sender = await prisma.user.findUnique({
      where: { id: currentUserId }
    })

    if (!sender) {
      return { success: false, error: "User not found" }
    }

    // Save to DB
    const message = await prisma.chatMessage.create({
      data: {
        content,
        senderId: sender.id,
        senderName: sender.name || sender.email.split("@")[0],
        receiverId: receiverId || null,
      },
      include: { user: true }
    })

    // Broadcast via Pusher if configured
    if (pusherServer) {
      await pusherServer.trigger("presence-team-chat", "new-message", message)
    } else {
      console.warn("Pusher server not configured. Message sent to DB but not broadcasted.")
    }

    return { success: true, message }
  } catch (error) {
    console.error("Failed to send message:", error)
    return { success: false, error: "Failed to send message" }
  }
}
