const fs = require('fs');

// 1. Update src/components/auto-refresh.tsx
const autoRefreshPath = 'src/components/auto-refresh.tsx';
const autoRefreshCode = `"use client"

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
`;

fs.writeFileSync(autoRefreshPath, autoRefreshCode, 'utf8');
console.log('✓ Successfully updated auto-refresh.tsx with modal and focus guards');

// 2. Update intervalMs in client-dashboard-layout.tsx
const layoutPath = 'src/components/layout/client-dashboard-layout.tsx';
let layoutContent = fs.readFileSync(layoutPath, 'utf8');
layoutContent = layoutContent.replace('<AutoRefresh intervalMs={10000} />', '<AutoRefresh intervalMs={30000} />');
fs.writeFileSync(layoutPath, layoutContent, 'utf8');
console.log('✓ Successfully updated client-dashboard-layout.tsx intervalMs to 30000');
