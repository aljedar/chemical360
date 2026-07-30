"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

interface AutoRefreshProps {
  intervalMs?: number;
}

export function AutoRefresh({ intervalMs = 30000 }: AutoRefreshProps) {
  const router = useRouter()

  useEffect(() => {
    const intervalId = setInterval(() => {
      // 1. Skip if tab/window is not visible
      if (document.visibilityState !== "visible") return

      // 2. Skip if ANY modal, dialog, drawer, or popover is currently open in DOM
      const hasOpenModal = !!document.querySelector(
        '[role="dialog"], [role="alertdialog"], [data-state="open"], .radix-dialog-content, [role="menu"], [role="popover"]'
      )
      if (hasOpenModal) return

      // 3. Skip if user is actively typing or focused in any input field
      const activeEl = document.activeElement
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          activeEl.getAttribute("contenteditable") === "true")
      ) {
        return
      }

      // Safe to refresh
      router.refresh()
    }, intervalMs)

    return () => clearInterval(intervalId)
  }, [router, intervalMs])

  return null // Logic-only component
}
