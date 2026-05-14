"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Lock, User } from "lucide-react"

export function LoginForm() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    username: "",
    password: ""
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const result = await signIn("credentials", {
        username: formData.username,
        password: formData.password,
        redirect: false
      })

      if (result?.error) {
        toast.error("Invalid credentials. Please try again.")
      } else {
        toast.success(`Welcome back, ${result?.user?.name || "User"}!`)
        router.push("/dashboard")
        router.refresh()
      }
    } catch (error) {
      console.error("Sign-in error:", error)
      toast.error("An error occurred during sign in.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="username" className="text-slate-200 text-xs font-bold uppercase tracking-widest pl-1">
          Username
        </Label>
        <div className="relative group">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-white transition-colors">
            <User className="h-4 w-4" />
          </div>
          <Input
            id="username"
            name="username"
            placeholder="jsfadmin"
            required
            autoComplete="username"
            className="pl-11 h-12 bg-white/5 border-white/10 text-white placeholder:text-slate-500 rounded-2xl focus-visible:ring-white/20 focus-visible:border-white/30 transition-all"
            value={formData.username}
            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-slate-200 text-xs font-bold uppercase tracking-widest pl-1">
          Password
        </Label>
        <div className="relative group">
          <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-white transition-colors">
            <Lock className="h-4 w-4" />
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••"
            required
            autoComplete="current-password"
            className="pl-11 h-12 bg-white/5 border-white/10 text-white placeholder:text-slate-500 rounded-2xl focus-visible:ring-white/20 focus-visible:border-white/30 transition-all"
            value={formData.password}
            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
          />
        </div>
      </div>

      <Button
        type="submit"
        disabled={isLoading}
        variant="gradient"
        className="w-full h-12 text-sm font-bold uppercase tracking-widest mt-4"
      >
        {isLoading ? "Authenticating..." : "Establish Secure Session"}
      </Button>
      
      <p className="text-center text-[10px] text-slate-500 font-medium uppercase tracking-[0.2em] pt-4 opacity-50">
        Authorized Access Only • ARC Control Systems
      </p>
    </form>
  )
}
