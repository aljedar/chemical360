"use client"

import * as React from "react"

const UAE_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Dubai",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: true,
})

/**
 * Live-updating UAE (Asia/Dubai, UTC+4) clock for the dashboard header.
 * Initializes on the client to avoid SSR hydration mismatches.
 */
export function UaeClock() {
  const [formattedTime, setFormattedTime] = React.useState<string>("--:--:-- --")

  React.useEffect(() => {
    const update = () => setFormattedTime(UAE_TIME_FORMATTER.format(new Date()))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="flex flex-col items-end">
      <span className="text-[10px] font-black text-[#17686F] uppercase tracking-[0.2em]">
        UAE TIME
      </span>
      <span className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums whitespace-nowrap">
        {formattedTime}
      </span>
    </div>
  )
}
