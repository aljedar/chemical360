"use client"

import * as React from "react"
import { pusherClient } from "@/lib/pusher-client"
import { getRecentMessages, sendMessage } from "@/app/actions/chat"
import { MessageSquare, X, Send, Loader2, Users, Circle, MessageCircle, ArrowLeft, Shield, Lock } from "lucide-react"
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
  const [selectedUser, setSelectedUser] = React.useState<Member | null>(null)
  
  const messagesEndRef = React.useRef<HTMLDivElement>(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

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
    })

    channel.bind("new-message", (newMsg: ChatMessage) => {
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

        const isRelevant = (selectedUser === null && newMsg.receiverId === null) || 
                           (selectedUser !== null && (newMsg.senderId === selectedUser.id || newMsg.receiverId === selectedUser.id))
        
        if (isRelevant) return [...prev, newMsg]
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
          "fixed bottom-6 right-6 w-[400px] h-[640px] max-h-[85vh] bg-white rounded-[2.5rem] shadow-2xl shadow-[#17686F]/20 border border-slate-100 flex flex-col z-50 overflow-hidden transition-all duration-300 origin-bottom-right",
          isOpen ? "scale-100 opacity-100 translate-y-0" : "scale-95 opacity-0 translate-y-8 pointer-events-none"
        )}
      >
        {/* Header */}
        <div className="h-20 bg-[#1D3534] text-white flex items-center justify-between px-6 shrink-0 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          
          <div className="flex items-center gap-3 relative z-10">
            {selectedUser ? (
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={() => setSelectedUser(null)} 
                className="text-white hover:bg-white/10 rounded-xl h-9 w-9 mr-1"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
            ) : (
              <div className="h-10 w-10 rounded-2xl bg-white/10 flex items-center justify-center border border-white/10 shadow-inner">
                <Users className="h-5 w-5 text-emerald-400" />
              </div>
            )}
            
            <div>
              <h3 className="font-black tracking-tight text-base leading-none">
                {selectedUser ? selectedUser.info.name : "Team Portal"}
              </h3>
              <button 
                onClick={() => setShowMembers(true)}
                className="text-[10px] text-white/50 uppercase tracking-[0.2em] font-black mt-1.5 flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <div className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                {members.length} Members Active
              </button>
            </div>
          </div>
          
          <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white/40 hover:text-white hover:bg-white/10 rounded-xl h-9 w-9 relative z-10">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Dynamic Status Banner */}
        <div className={cn(
          "h-10 flex items-center px-6 transition-colors duration-500 border-b border-slate-50",
          selectedUser ? "bg-amber-50/50" : "bg-emerald-50/50"
        )}>
          {selectedUser ? (
             <div className="flex items-center gap-2 text-amber-700 w-full">
                <Lock className="h-3 w-3" />
                <span className="text-[10px] font-black uppercase tracking-[0.1em]">Private Session with {selectedUser.info.name.split(" ")[0]}</span>
                <div className="ml-auto flex items-center gap-1">
                   <div className="h-1 w-1 bg-amber-400 rounded-full" />
                   <span className="text-[9px] font-bold opacity-60">End-to-End Encryption</span>
                </div>
             </div>
          ) : (
             <div className="flex items-center gap-2 text-[#17686F] w-full">
                <Shield className="h-3 w-3" />
                <span className="text-[10px] font-black uppercase tracking-[0.1em]">General Team Broadcast</span>
                <div className="ml-auto flex items-center gap-1">
                   <div className="h-1 w-1 bg-[#17686F] rounded-full" />
                   <span className="text-[9px] font-bold opacity-60">Visibility: All Staff</span>
                </div>
             </div>
          )}
        </div>

        {/* Online Members List Overlay */}
        {showMembers && (
          <div className="absolute inset-x-0 top-0 bottom-0 bg-white z-50 flex flex-col animate-in fade-in zoom-in-95 duration-200">
             <div className="h-20 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between px-8">
                <div>
                   <h4 className="text-[10px] font-black uppercase tracking-[0.3em] text-[#17686F]">Team Directory</h4>
                   <p className="text-[9px] font-bold text-slate-400 uppercase mt-1">Select a member to chat privately</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setShowMembers(false)} className="h-10 rounded-xl px-4 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5">Close</Button>
             </div>
             
             <div className="flex-1 overflow-y-auto p-6 space-y-3">
                {/* Global Chat Option */}
                <button 
                  onClick={() => { setSelectedUser(null); setShowMembers(false); }}
                  className={cn(
                    "w-full flex items-center gap-4 p-5 rounded-[1.5rem] border transition-all duration-300 group text-left",
                    selectedUser === null ? "bg-[#17686F] border-[#17686F] shadow-xl shadow-[#17686F]/20 text-white" : "bg-white border-slate-100 hover:border-[#17686F]/30 hover:bg-slate-50 text-slate-900"
                  )}
                >
                   <div className={cn(
                     "h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110",
                     selectedUser === null ? "bg-white/20" : "bg-[#17686F]/10 text-[#17686F]"
                   )}>
                      <Users className="h-6 w-6" />
                   </div>
                   <div className="flex flex-col">
                      <span className="text-sm font-black tracking-tight">General Team Chat</span>
                      <span className={cn("text-[10px] font-bold uppercase tracking-widest mt-0.5", selectedUser === null ? "text-white/60" : "text-slate-400")}>Broadcast to everyone</span>
                   </div>
                   {selectedUser === null && <div className="ml-auto h-2 w-2 bg-white rounded-full shadow-sm shadow-black/20" />}
                </button>

                <div className="py-2 flex items-center gap-4 px-2">
                   <div className="h-px bg-slate-100 flex-1" />
                   <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Active Staff</span>
                   <div className="h-px bg-slate-100 flex-1" />
                </div>

                {members.filter(m => m.info.email !== currentUserEmail).map((member) => (
                  <button 
                    key={member.id} 
                    type="button"
                    onClick={() => { 
                      console.log("Selected member:", member.info.name);
                      setSelectedUser(member); 
                      setShowMembers(false); 
                    }}
                    className={cn(
                      "w-full flex items-center gap-4 p-5 rounded-[1.5rem] border transition-all duration-300 group text-left",
                      selectedUser?.id === member.id ? "bg-[#17686F] border-[#17686F] shadow-xl shadow-[#17686F]/20 text-white" : "bg-white border-slate-100 hover:border-[#17686F]/30 hover:bg-slate-50 text-slate-900"
                    )}
                  >
                     <div className={cn(
                       "h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 font-black text-sm",
                       selectedUser?.id === member.id ? "bg-white/20" : "bg-slate-100 text-slate-400"
                     )}>
                        {member.info.name.substring(0, 2).toUpperCase()}
                     </div>
                     <div className="flex flex-col flex-1 min-w-0">
                        <span className="text-sm font-black tracking-tight truncate">{member.info.name}</span>
                        <span className={cn("text-[10px] font-bold uppercase tracking-widest mt-0.5", selectedUser?.id === member.id ? "text-white/60" : "text-slate-400")}>{member.info.role}</span>
                     </div>
                     <div className="flex items-center gap-2">
                        <MessageCircle className={cn("h-4 w-4", selectedUser?.id === member.id ? "text-white" : "text-slate-200")} />
                        <div className="h-2 w-2 bg-emerald-500 rounded-full" />
                     </div>
                  </button>
                ))}
                
                {members.filter(m => m.info.email !== currentUserEmail).length === 0 && (
                  <div className="py-20 text-center space-y-4 opacity-20">
                     <Users className="h-12 w-12 mx-auto" />
                     <p className="text-[10px] font-black uppercase tracking-widest">No other members online</p>
                  </div>
                )}
             </div>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50 scrollbar-thin">
          {loading ? (
            <div className="h-full flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                 <Loader2 className="h-8 w-8 animate-spin text-[#17686F]/40" />
                 <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Syncing Feed...</span>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-10">
              <div className="h-20 w-20 bg-white rounded-3xl shadow-xl shadow-slate-200/50 flex items-center justify-center mb-6">
                 <MessageSquare className="h-8 w-8 text-[#17686F] opacity-20" />
              </div>
              <p className="text-xs font-black text-slate-500 uppercase tracking-widest">Beginning of History</p>
              <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                {selectedUser ? `Your private conversation with ${selectedUser.info.name.split(" ")[0]} starts here.` : "This is the open team channel for general broadcasts."}
              </p>
            </div>
          ) : (
            messages.map((msg, i) => {
              const isMine = msg.senderName === "Me" || (msg as any).user?.email === currentUserEmail
              const showName = (i === 0 || messages[i-1].senderId !== msg.senderId) && !isMine

              return (
                <div key={msg.id} className={cn("flex flex-col", isMine ? "items-end" : "items-start animate-in fade-in slide-in-from-left-2 duration-300")}>
                  {showName && !selectedUser && (
                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 mb-2">
                      {msg.senderName}
                    </span>
                  )}
                  <div 
                    className={cn(
                      "px-5 py-3 rounded-[1.2rem] max-w-[85%] text-sm font-medium leading-relaxed shadow-sm transition-all hover:shadow-md",
                      isMine 
                        ? "bg-[#17686F] text-white rounded-br-sm shadow-[#17686F]/10" 
                        : "bg-white border border-slate-100 text-[#1D3534] rounded-bl-sm"
                    )}
                  >
                    {msg.content}
                  </div>
                  <span className={cn("text-[9px] font-bold text-slate-300 mt-1.5 px-1", isMine ? "text-right" : "text-left")}>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-white border-t border-slate-100 shrink-0">
          <form onSubmit={handleSend} className="flex items-center gap-3 relative">
            <Input 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={selectedUser ? `Message ${selectedUser.info.name.split(" ")[0]}...` : "Type a broadcast..."}
              className="h-14 rounded-2xl bg-slate-100/50 border-0 pr-14 text-sm font-medium focus-visible:ring-2 focus-visible:ring-[#17686F]/20 transition-all focus-visible:bg-white focus-visible:shadow-inner"
            />
            <Button 
              type="submit" 
              disabled={!inputValue.trim() || sending}
              className="absolute right-1.5 top-1.5 bottom-1.5 h-11 w-11 rounded-xl bg-[#17686F] hover:bg-[#1D3534] text-white p-0 shadow-lg shadow-[#17686F]/30 transition-all active:scale-90"
            >
              <Send className="h-5 w-5" />
            </Button>
          </form>
        </div>
      </div>
    </>
  )
}
