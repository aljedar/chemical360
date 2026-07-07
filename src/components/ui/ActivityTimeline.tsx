"use client"

import { useEffect, useState } from "react"
import { format } from "date-fns"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Clock, XCircle, Activity } from "lucide-react"

interface AuditLog {
  id: string
  entityType: string
  entityId: string
  action: string
  previousState: string | null
  newState: string | null
  userId: string | null
  userName: string | null
  comments: string | null
  createdAt: string
}

export function ActivityTimeline({ entityId }: { entityId: string }) {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchLogs() {
      try {
        const res = await fetch(`/api/audit?entityId=${entityId}`)
        if (res.ok) {
          const data = await res.json()
          setLogs(data)
        }
      } catch (error) {
        console.error("Failed to fetch logs", error)
      } finally {
        setLoading(false)
      }
    }
    fetchLogs()
  }, [entityId])

  if (loading) {
    return <div className="p-4 text-sm text-gray-500">Loading timeline...</div>
  }

  if (logs.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium">Activity Timeline</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-500">No activity recorded yet.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Activity Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {logs.map((log) => {
            const isApproval = log.action === "APPROVAL_GRANTED"
            const isRejection = log.action === "APPROVAL_REJECTED"
            const isRequest = log.action === "APPROVAL_REQUESTED"

            return (
              <div key={log.id} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <div className="h-2 w-2 rounded-full bg-gray-300 mt-2" />
                  <div className="h-full w-px bg-gray-200 mt-1" />
                </div>
                <div className="pb-4">
                  <p className="text-sm font-medium text-gray-900">
                    {log.action.replace(/_/g, " ")}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {format(new Date(log.createdAt), "MMM d, yyyy h:mm a")} by{" "}
                    <span className="font-medium text-gray-700">{log.userName || "System"}</span>
                  </p>
                  {log.comments && (
                    <p className="text-sm text-gray-600 mt-2 bg-gray-50 p-2 rounded-md border border-gray-100 italic">
                      "{log.comments}"
                    </p>
                  )}
                  {log.newState && (
                    <p className="text-xs text-blue-600 mt-1 font-medium">
                      Status changed: {log.previousState || "None"} ? {log.newState}
                    </p>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
