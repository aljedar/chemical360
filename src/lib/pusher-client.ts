import PusherClient from "pusher-js"

const key = process.env.NEXT_PUBLIC_PUSHER_KEY || ""
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER || ""

export const pusherClient = new PusherClient(
  key,
  {
    cluster: cluster,
    authEndpoint: "/api/pusher/auth",
    auth: {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    },
  }
)
