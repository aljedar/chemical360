import PusherServer from "pusher"

const appId = process.env.PUSHER_APP_ID
const key = process.env.NEXT_PUBLIC_PUSHER_KEY
const secret = process.env.PUSHER_SECRET
const cluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER

// We export a function or a constant that can be null if config is missing
// to prevent the entire app from crashing on import.
export const pusherServer = (appId && key && secret && cluster) 
  ? new PusherServer({
      appId,
      key,
      secret,
      cluster,
      useTLS: true,
    })
  : null
