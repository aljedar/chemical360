"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

interface AutoRefreshProps {
  intervalMs?: number;
}

export function AutoRefresh({ intervalMs = 10000 }: AutoRefreshProps) {
  const router = useRouter()

  useEffect(() => {
    const intervalId = setInterval(() => {
      // Only refresh if the browser window is in focus
      if (document.visibilityState === "visible") {
        router.refresh()
      }
    }, intervalMs)

    return () => clearInterval(intervalId)
  }, [router, intervalMs])

  return null // This is a logic-only component, it renders nothing
}
