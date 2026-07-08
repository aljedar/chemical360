"use client"
import { useSearchParams } from "next/navigation"

export function PreviewModeStyles() {
  const searchParams = useSearchParams()
  if (searchParams.get("previewMode") === "true") {
    return (
      <style dangerouslySetInnerHTML={{ __html: `
        aside { display: none !important; }
        header { display: none !important; }
        .lg\\:pl-\\[288px\\] { padding-left: 0 !important; }
        .lg\\:pl-24 { padding-left: 0 !important; }
        main { padding: 0 !important; margin: 0 !important; height: 100vh !important; overflow-y: auto !important; max-width: 100% !important; }
        body { background: #f8f9fd !important; overflow: hidden !important; }
        .team-chat-widget { display: none !important; }
        .command-menu-trigger { display: none !important; }
      `}} />
    )
  }
  return null
}
