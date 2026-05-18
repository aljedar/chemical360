// pusher-js is browser-only — guard against SSR instantiation
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let pusherClient: any = null

if (typeof window !== "undefined") {
  const Pusher = require("pusher-js")
  pusherClient = new Pusher(
    process.env.NEXT_PUBLIC_PUSHER_KEY!,
    {
      cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
      authEndpoint: "/api/pusher/auth",
      auth: {
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    }
  )

  pusherClient!.connection.bind("state_change", (states: any) => {
    console.log("Pusher Connection State:", states.current)
  })

  pusherClient!.connection.bind("error", (err: any) => {
    console.error("Pusher Connection Error:", err)
  })
}

export { pusherClient }
