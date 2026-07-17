"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import { Upload, CheckCircle2, User as UserIcon } from "lucide-react"

export function SignaturesManager({ users }: { users: any[] }) {
  const [uploading, setUploading] = useState<string | null>(null)
  
  // Since we save them as [userId].png, we can preview them by busting cache with Date.now()
  const [cacheBuster, setCacheBuster] = useState(Date.now())

  const handleUpload = async (userId: string, file: File) => {
    if (!file) return

    setUploading(userId)
    try {
      const formData = new FormData()
      formData.append("file", file)
      formData.append("userId", userId)

      const res = await fetch("/api/upload-signature", {
        method: "POST",
        body: formData,
      })

      const data = await res.json()

      if (data.success) {
        toast.success("Signature uploaded successfully!")
        setCacheBuster(Date.now())
      } else {
        toast.error("Failed to upload signature.")
      }
    } catch (err) {
      toast.error("An error occurred during upload.")
    } finally {
      setUploading(null)
    }
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {users.map((user) => (
        <Card key={user.id} className="border border-slate-100 shadow-sm rounded-xl bg-white overflow-hidden">
          <CardHeader className="bg-slate-50 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-blue-50 flex items-center justify-center text-[#17686F]">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <CardTitle className="text-sm font-bold text-slate-800">{user.name}</CardTitle>
                <CardDescription className="text-xs">{user.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 flex flex-col gap-4">
            <div className="border-2 border-dashed border-slate-200 rounded-lg h-32 flex items-center justify-center bg-slate-50 relative overflow-hidden group">
              {/* Try to load the image. Fallback using object-error or similar could be complex, 
                  so we just assume it exists if uploaded, otherwise broken image alt shows */}
              <img 
                src={user.signatureUrl || `/signatures/${user.id}.png?t=${cacheBuster}`} 
                alt={`${user.name} signature`}
                className="max-h-full max-w-full object-contain mix-blend-multiply opacity-80"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                  (e.target as HTMLImageElement).parentElement?.classList.add('no-signature');
                }}
                onLoad={(e) => {
                  (e.target as HTMLImageElement).style.display = 'block';
                  (e.target as HTMLImageElement).parentElement?.classList.remove('no-signature');
                }}
              />
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-0 [.no-signature_&]:opacity-100">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">No Signature</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Label htmlFor={`upload-${user.id}`} className="cursor-pointer flex-1">
                <div className="flex items-center justify-center gap-2 h-9 w-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-md transition-colors">
                  <Upload className="h-4 w-4" />
                  {uploading === user.id ? "Uploading..." : "Upload Image"}
                </div>
              </Label>
              <Input 
                id={`upload-${user.id}`} 
                type="file" 
                accept="image/*" 
                className="hidden" 
                disabled={uploading === user.id}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleUpload(user.id, file)
                }}
              />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
