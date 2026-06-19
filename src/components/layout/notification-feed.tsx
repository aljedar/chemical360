"use client"

import * as React from "react"
import { Bell, Check, Info } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useRouter } from "next/navigation"
import { formatDistanceToNow } from "date-fns"
import { cn } from "@/lib/utils"

type Notification = {
  id: string
  title: string
  message: string
  read: boolean
  link: string | null
  createdAt: string
}

export function NotificationFeed() {
  const [notifications, setNotifications] = React.useState<Notification[]>([])
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  const fetchNotifications = React.useCallback(async () => {
    try {
      const res = await fetch("/api/notifications")
      if (res.ok) {
        const data = await res.json()
        setNotifications(data)
      }
    } catch (e) {
      console.error("Failed to fetch notifications", e)
    }
  }, [])

  React.useEffect(() => {
    fetchNotifications()
    // Poll every minute
    const interval = setInterval(fetchNotifications, 60000)
    return () => clearInterval(interval)
  }, [fetchNotifications])

  const unreadCount = notifications.filter(n => !n.read).length

  const handleNotificationClick = async (n: Notification) => {
    if (!n.read) {
      await fetch("/api/notifications", {
        method: "POST",
        body: JSON.stringify({ id: n.id })
      })
      setNotifications(prev => prev.map(notif => notif.id === n.id ? { ...notif, read: true } : notif))
    }
    if (n.link) {
      router.push(n.link)
      setOpen(false)
    }
  }

  const markAllRead = async () => {
    await fetch("/api/notifications", { method: "POST", body: JSON.stringify({}) })
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div className="relative p-2.5 text-slate-400 hover:text-[#17686F] transition-all cursor-pointer bg-slate-50/80 rounded-xl border border-indigo-50/50 hover:bg-white hover:shadow-lg hover:shadow-indigo-100/30">
           <Bell className="h-5 w-5" />
           {unreadCount > 0 && (
             <div className="absolute -top-1 -right-1 h-4 w-4 bg-rose-500 rounded-full border-2 border-white flex items-center justify-center">
                <span className="text-[8px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
             </div>
           )}
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0 rounded-2xl shadow-xl border-slate-100/60 bg-white z-[100]" align="end">
        <div className="flex items-center justify-between p-4 border-b border-slate-100">
          <h4 className="font-bold text-sm text-slate-900">Notifications</h4>
          {unreadCount > 0 && (
            <button 
              onClick={markAllRead}
              className="text-[10px] font-bold text-[#17686F] hover:underline uppercase tracking-wider"
            >
              Mark all read
            </button>
          )}
        </div>
        <ScrollArea className="h-[300px]">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
              <Bell className="h-8 w-8 opacity-20 mb-2" />
              <p className="text-xs font-medium">No notifications yet</p>
            </div>
          ) : (
            <div className="flex flex-col">
              {notifications.map(n => (
                <button
                  key={n.id}
                  onClick={() => handleNotificationClick(n)}
                  className={cn(
                    "flex items-start gap-3 p-4 text-left transition-colors hover:bg-slate-50 border-b border-slate-50 last:border-0",
                    !n.read ? "bg-indigo-50/30" : ""
                  )}
                >
                  <div className={cn("mt-1 rounded-full p-1.5 shrink-0", !n.read ? "bg-indigo-100 text-indigo-600" : "bg-slate-100 text-slate-400")}>
                    {!n.read ? <Info className="h-3 w-3" /> : <Check className="h-3 w-3" />}
                  </div>
                  <div className="space-y-1">
                    <p className={cn("text-xs leading-tight", !n.read ? "font-bold text-slate-900" : "font-medium text-slate-600")}>
                      {n.title}
                    </p>
                    <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                      {n.message}
                    </p>
                    <p className="text-[9px] font-medium text-slate-400 pt-1">
                      {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
