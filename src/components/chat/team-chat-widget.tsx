"use client"

import * as React from "react"
import { pusherClient } from "@/lib/pusher-client"
import { getRecentMessages, sendMessage } from "@/app/actions/chat"
import { MessageSquare, X, Send, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  content: string
  createdAt: Date
}

export function TeamChatWidget({ currentUserEmail }: { currentUserEmail: string }) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [inputValue, setInputValue] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [sending, setSending] = React.useState(false)
  
  const messagesEndRef = React.useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  React.useEffect(() => {
    if (isOpen && loading) {
      getRecentMessages().then((data) => {
        setMessages(data as any[])
        setLoading(false)
        setTimeout(scrollToBottom, 100)
      })
    }
  }, [isOpen, loading])

  React.useEffect(() => {
    // Subscribe to pusher channel
    const channel = pusherClient.subscribe("team-chat")
    
    channel.bind("new-message", (newMsg: ChatMessage) => {
      setMessages((prev) => {
        // Prevent duplicate messages if we are the sender
        if (prev.find(m => m.id === newMsg.id)) return prev
        return [...prev, newMsg]
      })
      setTimeout(scrollToBottom, 100)
    })

    return () => {
      pusherClient.unsubscribe("team-chat")
    }
  }, [])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || sending) return

    const tempContent = inputValue
    setInputValue("")
    setSending(true)

    // Optimistically add message
    const tempId = `temp-${Date.now()}`
    setMessages(prev => [...prev, {
      id: tempId,
      senderId: "me",
      senderName: "Me", // Will be replaced by server
      content: tempContent,
      createdAt: new Date()
    }])
    setTimeout(scrollToBottom, 50)

    const result = await sendMessage(tempContent)
    
    if (result.success && result.message) {
      setMessages(prev => prev.map(m => m.id === tempId ? result.message as any : m))
    } else {
      // Revert if failed
      setMessages(prev => prev.filter(m => m.id !== tempId))
    }
    setSending(false)
  }

  return (
    <>
      {/* Floating Action Button */}
      <Button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 h-14 w-14 rounded-full bg-[#17686F] hover:bg-[#125358] text-white shadow-2xl shadow-[#17686F]/40 transition-all z-50 p-0 border-0 flex items-center justify-center",
          isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"
        )}
      >
        <MessageSquare className="h-6 w-6" />
      </Button>

      {/* Chat Window */}
      <div 
        className={cn(
          "fixed bottom-6 right-6 w-[380px] h-[600px] max-h-[80vh] bg-white rounded-3xl shadow-2xl shadow-[#17686F]/20 border border-slate-100 flex flex-col z-50 overflow-hidden transition-all duration-300 origin-bottom-right",
          isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-8 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="h-16 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white flex items-center justify-between px-6 shrink-0">
          <div>
            <h3 className="font-black tracking-tight text-lg">Team Chat</h3>
            <p className="text-[10px] text-white/70 uppercase tracking-widest font-bold">Internal Comms</p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white hover:bg-white/20 rounded-xl h-8 w-8">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 scrollbar-thin">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#17686F]/30" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 opacity-50">
              <MessageSquare className="h-12 w-12 text-[#17686F] mb-4 opacity-20" />
              <p className="text-sm font-bold text-slate-500">No messages yet</p>
              <p className="text-xs text-slate-400 mt-1">Start the conversation with your team.</p>
            </div>
          ) : (
            messages.map((msg, i) => {
              const isMine = msg.senderName === "Me" || (msg as any).user?.email === currentUserEmail // optimistic is 'Me'
              const showName = i === 0 || messages[i-1].senderId !== msg.senderId

              return (
                <div key={msg.id} className={cn("flex flex-col", isMine ? "items-end" : "items-start")}>
                  {showName && !isMine && (
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1">
                      {msg.senderName}
                    </span>
                  )}
                  <div 
                    className={cn(
                      "px-4 py-2.5 rounded-2xl max-w-[85%] text-sm font-medium leading-relaxed",
                      isMine 
                        ? "bg-[#17686F] text-white rounded-br-sm" 
                        : "bg-white border border-slate-100 text-slate-800 rounded-bl-sm shadow-sm"
                    )}
                  >
                    {msg.content}
                  </div>
                  <span className={cn("text-[9px] font-bold text-slate-300 mt-1", isMine ? "mr-1" : "ml-1")}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 bg-white border-t border-slate-50 shrink-0">
          <form onSubmit={handleSend} className="flex items-center gap-2 relative">
            <Input 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type a message..."
              className="h-12 rounded-2xl bg-slate-50 border-0 pr-12 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#17686F]/30"
            />
            <Button 
              type="submit" 
              disabled={!inputValue.trim() || sending}
              className="absolute right-1 top-1 bottom-1 h-10 w-10 rounded-xl bg-[#17686F] hover:bg-[#125358] text-white p-0"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </>
  )
}
