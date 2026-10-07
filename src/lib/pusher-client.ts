// pusher-js is browser-only — guard against SSR instantiation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pusherClient: any = null

if (typeof window !== "undefined") {
  const pusherKey = process.env.NEXT_PUBLIC_PUSHER_KEY
  const pusherCluster = process.env.NEXT_PUBLIC_PUSHER_CLUSTER

  if (pusherKey && pusherCluster) {
    try {
      const PusherLib = require("pusher-js")
      const Pusher = PusherLib.default || PusherLib.Pusher || PusherLib
      if (typeof Pusher === "function") {
        pusherClient = new Pusher(pusherKey, {
          cluster: pusherCluster,
          authEndpoint: "/api/pusher/auth",
          auth: {
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
            },
          },
        })

        pusherClient.connection?.bind("state_change", (states: any) => {
          console.log("Pusher Connection State:", states.current)
        })

        pusherClient.connection?.bind("error", (err: any) => {
          console.error("Pusher Connection Error:", err)
        })
      }
    } catch (err) {
      console.warn("Pusher client failed to initialize:", err)
    }
  }
}

export { pusherClient }
