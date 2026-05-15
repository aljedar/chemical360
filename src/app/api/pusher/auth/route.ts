import { pusherServer } from "@/lib/pusher-server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { NextResponse } from "next/server"

export async function POST(request: Request) {
  try {
    const session: any = await getServerSession(authOptions)
    if (!session?.user?.email) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const body = await request.formData()
    const socketId = body.get("socket_id") as string
    const channel = body.get("channel_name") as string

    if (!socketId || !channel) {
      return new NextResponse("Bad Request", { status: 400 })
    }

    const presenceData = {
      user_id: session.user.id || session.user.email,
      user_info: {
        name: session.user.name,
        email: session.user.email,
        role: session.user.role,
      }
    }

    if (!pusherServer) {
      console.warn("Pusher server not configured. Presence features disabled.")
      return new NextResponse("Pusher not configured", { status: 503 })
    }

    const authResponse = pusherServer.authorizeChannel(socketId, channel, presenceData)
    console.log("Pusher Auth Success for channel:", channel)
    return NextResponse.json(authResponse)
  } catch (error) {
    console.error("Pusher auth error:", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
}
