"use client"

import * as React from "react"
import { pusherClient } from "@/lib/pusher-client"
import { getRecentMessages, sendMessage } from "@/app/actions/chat"
import { MessageSquare, X, Send, Loader2, Users, Circle, MessageCircle, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface ChatMessage {
  id: string
  senderId: string
  senderName: string
  content: string
  receiverId?: string | null
  createdAt: Date
}

interface Member {
  id: string
  info: {
    name: string
    email: string
    role: string
  }
}

export function TeamChatWidget({ currentUserEmail }: { currentUserEmail: string }) {
  const [isOpen, setIsOpen] = React.useState(false)
  const [messages, setMessages] = React.useState<ChatMessage[]>([])
  const [members, setMembers] = React.useState<Member[]>([])
  const [inputValue, setInputValue] = React.useState("")
  const [loading, setLoading] = React.useState(true)
  const [sending, setSending] = React.useState(false)
  const [showMembers, setShowMembers] = React.useState(false)
  const [selectedUser, setSelectedUser] = React.useState<Member | null>(null) // null means Team Chat
  
  const messagesEndRef = React.useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  // Fetch messages when window opens OR when selected user changes
  React.useEffect(() => {
    if (isOpen) {
      setLoading(true)
      getRecentMessages(selectedUser?.id).then((data) => {
        setMessages(data as any[])
        setLoading(false)
        setTimeout(scrollToBottom, 100)
      })
    }
  }, [isOpen, selectedUser])

  React.useEffect(() => {
    const channel = pusherClient.subscribe("presence-team-chat")
    
    channel.bind("pusher:subscription_succeeded", (members: any) => {
      const initialMembers: Member[] = []
      members.each((member: any) => initialMembers.push({ id: member.id, info: member.info }))
      setMembers(initialMembers)
    })

    channel.bind("pusher:member_added", (member: any) => {
      setMembers((prev) => {
        if (prev.find(m => m.id === member.id)) return prev
        return [...prev, { id: member.id, info: member.info }]
      })
    })

    channel.bind("pusher:member_removed", (member: any) => {
      setMembers((prev) => prev.filter((m) => m.id !== member.id))
      // If the selected user went offline, maybe stay in the chat or show offline?
      // For now we just stay.
    })

    channel.bind("new-message", (newMsg: ChatMessage) => {
      // Check if this message belongs in our current view
      const isForMe = (newMsg.receiverId === null && selectedUser === null) || // Team message
                     (selectedUser && (
                       (newMsg.senderId === selectedUser.id && (newMsg as any).receiver?.email === currentUserEmail) ||
                       (newMsg.senderId === "me" && newMsg.receiverId === selectedUser.id)
                     ))

      setMessages((prev) => {
        const exists = prev.some(m => 
          m.id === newMsg.id || 
          (m.senderId === "me" && m.content === newMsg.content && Math.abs(new Date(m.createdAt).getTime() - new Date(newMsg.createdAt).getTime()) < 5000)
        )
        if (exists) {
          return prev.map(m => 
            (m.id.startsWith("temp-") && m.content === newMsg.content) ? newMsg : m
          )
        }

        // Only append if it matches current view
        // In a real app, we might want to show a notification if it's for another channel
        if (isForMe || newMsg.receiverId === null || newMsg.receiverId === (newMsg as any).receiverId) {
           // To keep it simple, we check if the message is relevant to the UI state
           const relevant = (selectedUser === null && newMsg.receiverId === null) || 
                            (selectedUser !== null && (newMsg.senderId === selectedUser.id || newMsg.receiverId === selectedUser.id))
           
           if (relevant) return [...prev, newMsg]
        }
        return prev
      })
      setTimeout(scrollToBottom, 100)
    })

    return () => {
      pusherClient.unsubscribe("presence-team-chat")
    }
  }, [selectedUser, currentUserEmail])

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!inputValue.trim() || sending) return

    const tempContent = inputValue
    setInputValue("")
    setSending(true)

    // Optimistically add message
    const tempId = `temp-${Date.now()}`
    const optimisticMsg = {
      id: tempId,
      senderId: "me",
      senderName: "Me",
      content: tempContent,
      receiverId: selectedUser?.id || null,
      createdAt: new Date()
    }
    setMessages(prev => [...prev, optimisticMsg])
    setTimeout(scrollToBottom, 50)

    const result = await sendMessage(tempContent, selectedUser?.id)
    
    if (!result.success) {
      setMessages(prev => prev.filter(m => m.id !== tempId))
      alert(result.error || "Failed to send message")
    }
    setSending(false)
  }

  return (
    <>
      <Button
        onClick={() => setIsOpen(true)}
        className={cn(
          "fixed bottom-6 right-6 h-14 w-14 rounded-full bg-[#17686F] hover:bg-[#125358] text-white shadow-2xl shadow-[#17686F]/40 transition-all z-50 p-0 border-0 flex items-center justify-center",
          isOpen ? "scale-0 opacity-0" : "scale-100 opacity-100"
        )}
      >
        <MessageSquare className="h-6 w-6" />
      </Button>

      <div 
        className={cn(
          "fixed bottom-6 right-6 w-[400px] h-[600px] max-h-[80vh] bg-white rounded-3xl shadow-2xl shadow-[#17686F]/20 border border-slate-100 flex flex-col z-50 overflow-hidden transition-all duration-300 origin-bottom-right",
          isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-8 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="h-20 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            {selectedUser ? (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setSelectedUser(null)} 
                className="text-white hover:bg-white/20 rounded-xl h-8 w-8 mr-1"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            ) : (
              <div className="relative">
                <div className="h-10 w-10 rounded-xl bg-white/20 flex items-center justify-center border border-white/20">
                  <Users className="h-5 w-5" />
                </div>
              </div>
            )}
            
            <div>
              <h3 className="font-black tracking-tight text-base leading-none">
                {selectedUser ? selectedUser.info.name : "Team Portal"}
              </h3>
              <button 
                onClick={() => setShowMembers(true)}
                className="text-[10px] text-white/70 uppercase tracking-widest font-bold mt-1 flex items-center gap-1 hover:text-white transition-colors"
              >
                {selectedUser ? (
                  <span className="flex items-center gap-1"><Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" /> Online</span>
                ) : (
                  <span className="flex items-center gap-1"><Circle className="h-2 w-2 fill-emerald-500 text-emerald-500" /> {members.length} Active</span>
                )}
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white hover:bg-white/20 rounded-xl h-8 w-8">
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Online Members List Overlay */}
        {showMembers && (
          <div className="absolute inset-x-0 top-0 bottom-0 bg-white z-50 flex flex-col animate-in slide-in-from-bottom duration-300">
             <div className="h-20 bg-slate-50 border-b border-slate-100 flex items-center justify-between px-6">
                <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Team Directory</h4>
                <Button variant="ghost" size="sm" onClick={() => setShowMembers(false)} className="h-8 rounded-xl text-[10px] font-bold uppercase tracking-widest text-[#17686F] hover:bg-[#17686F]/5">Close</Button>
             </div>
             
             <div className="flex-1 overflow-y-auto p-4 space-y-2">
                {/* Global Chat Option */}
                <button 
                  onClick={() => { setSelectedUser(null); setShowMembers(false); }}
                  className={cn(
                    "w-full flex items-center gap-3 p-4 rounded-2xl border transition-all",
                    selectedUser === null ? "bg-[#17686F]/5 border-[#17686F]/20 shadow-sm" : "bg-white border-transparent hover:bg-slate-50"
                  )}
                >
                   <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#17686F] to-[#008F72] flex items-center justify-center text-white">
                      <Users className="h-5 w-5" />
                   </div>
                   <div className="flex flex-col items-start">
                      <span className="text-xs font-bold text-slate-900">General Team Chat</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Public Channel</span>
                   </div>
                   {selectedUser === null && <Circle className="ml-auto h-2 w-2 fill-[#17686F] text-[#17686F]" />}
                </button>

                <div className="py-2 px-2">
                   <div className="h-px bg-slate-100 w-full" />
                </div>

                {members.filter(m => m.info.email !== currentUserEmail).map((member) => (
                  <button 
                    key={member.id} 
                    onClick={() => { setSelectedUser(member); setShowMembers(false); }}
                    className={cn(
                      "w-full flex items-center gap-3 p-4 rounded-2xl border transition-all",
                      selectedUser?.id === member.id ? "bg-[#17686F]/5 border-[#17686F]/20 shadow-sm" : "bg-white border-transparent hover:bg-slate-50"
                    )}
                  >
                     <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-bold uppercase">
                        {member.info.name.substring(0, 2)}
                     </div>
                     <div className="flex flex-col items-start">
                        <span className="text-xs font-bold text-slate-900">{member.info.name}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{member.info.role}</span>
                     </div>
                     <div className="ml-auto flex items-center gap-2">
                        <MessageCircle className="h-4 w-4 text-slate-300" />
                        <div className="h-2 w-2 bg-emerald-500 rounded-full" />
                     </div>
                  </button>
                ))}
             </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50 scrollbar-thin">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-[#17686F]/30" />
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4 opacity-50">
              <MessageSquare className="h-12 w-12 text-[#17686F] mb-4 opacity-20" />
              <p className="text-sm font-bold text-slate-500">
                {selectedUser ? `Private Chat with ${selectedUser.info.name.split(" ")[0]}` : "Secure Protocol Established"}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {selectedUser ? "Only the two of you can see these messages." : "Communications are encrypted and live."}
              </p>
            </div>
          ) : (
            messages.map((msg, i) => {
              const isMine = msg.senderName === "Me" || (msg as any).user?.email === currentUserEmail
              const showName = (i === 0 || messages[i-1].senderId !== msg.senderId) && !isMine

              return (
                <div key={msg.id} className={cn("flex flex-col", isMine ? "items-end" : "items-start")}>
                  {showName && !selectedUser && (
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1 mb-1">
                      {msg.senderName}
                    </span>
                  )}
                  <div 
                    className={cn(
                      "px-4 py-2.5 rounded-2xl max-w-[85%] text-sm font-medium leading-relaxed",
                      isMine 
                        ? "bg-[#17686F] text-white rounded-br-sm shadow-lg shadow-[#17686F]/20" 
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
              placeholder={selectedUser ? `Message ${selectedUser.info.name.split(" ")[0]}...` : "Broadcasting to team..."}
              className="h-12 rounded-2xl bg-slate-50 border-0 pr-12 text-sm font-medium focus-visible:ring-1 focus-visible:ring-[#17686F]/30"
            />
            <Button 
              type="submit" 
              disabled={!inputValue.trim() || sending}
              className="absolute right-1 top-1 bottom-1 h-10 w-10 rounded-xl bg-[#17686F] hover:bg-[#125358] text-white p-0 shadow-lg shadow-[#17686F]/20 transition-all active:scale-95"
            >
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </>
  )
}
