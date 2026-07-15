import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { format } from "date-fns"
import { Activity, Search } from "lucide-react"

export const dynamic = 'force-dynamic'

export default async function GlobalSystemLogsPage() {
  const session: any = await getServerSession(authOptions)
  
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard")
  }

  // Fetch the latest 500 audit logs across the entire system
  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 500
  })

  // Helper to color code actions
  const getActionColor = (action: string) => {
    const a = action.toUpperCase()
    if (a.includes("CREATE") || a.includes("NEW")) return "bg-emerald-100 text-emerald-800 border-emerald-200"
    if (a.includes("UPDATE") || a.includes("EDIT")) return "bg-blue-100 text-blue-800 border-blue-200"
    if (a.includes("DELETE") || a.includes("CANCEL")) return "bg-red-100 text-red-800 border-red-200"
    if (a.includes("APPROVE") || a.includes("RECEIVE")) return "bg-purple-100 text-purple-800 border-purple-200"
    return "bg-slate-100 text-slate-800 border-slate-200"
  }

  // Helper to color code modules
  const getModuleColor = (entity: string) => {
    const e = entity.toUpperCase()
    if (e.includes("QUOTATION")) return "bg-amber-100 text-amber-800"
    if (e.includes("JOB_ORDER")) return "bg-indigo-100 text-indigo-800"
    if (e.includes("PURCHASE_ORDER")) return "bg-sky-100 text-sky-800"
    if (e.includes("SUPPLIER")) return "bg-rose-100 text-rose-800"
    return "bg-gray-100 text-gray-800"
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight flex items-center gap-2">
          <Activity className="h-8 w-8 text-[#17686F]" />
          System Activity Logs
        </h1>
        <p className="text-slate-500">
          Global audit trail of all changes made across the ARC System.
        </p>
      </div>

      <Card className="border-0 shadow-lg shadow-slate-200/50 bg-white overflow-hidden rounded-2xl">
        <CardHeader className="border-b border-slate-100 bg-slate-50/50 px-6 py-4 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-lg font-bold text-slate-800">Recent Activity</CardTitle>
            <CardDescription>Showing the latest 500 system events</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/80 hover:bg-slate-50/80 border-b border-slate-100">
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap px-6 py-4">Date & Time</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap py-4">User</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap py-4">Module</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap py-4">Action</TableHead>
                  <TableHead className="font-semibold text-slate-700 whitespace-nowrap py-4">Reference ID</TableHead>
                  <TableHead className="font-semibold text-slate-700 py-4 max-w-md">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                      <Search className="h-12 w-12 mx-auto text-slate-300 mb-4" />
                      <p className="font-medium text-slate-600">No activity logs found</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id} className="hover:bg-slate-50/50 transition-colors border-b border-slate-100/50">
                      <TableCell className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col">
                          <span className="font-medium text-slate-900">{format(new Date(log.createdAt), "dd MMM yyyy")}</span>
                          <span className="text-xs text-slate-500">{format(new Date(log.createdAt), "hh:mm a")}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs">
                            {(log.userName || "?").charAt(0).toUpperCase()}
                          </div>
                          <span className="font-medium text-slate-700">{log.userName || "System"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 whitespace-nowrap">
                        <Badge variant="secondary" className={\`\${getModuleColor(log.entityType)} font-bold tracking-wider text-[10px] uppercase border-0\`}>
                          {log.entityType.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4 whitespace-nowrap">
                        <Badge variant="outline" className={\`\${getActionColor(log.action)} font-bold text-[10px] uppercase tracking-wider\`}>
                          {log.action.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="py-4 whitespace-nowrap">
                        <code className="text-xs bg-slate-100 px-2 py-1 rounded text-slate-700 font-mono">
                          {log.entityId.substring(0, 8).toUpperCase()}...
                        </code>
                      </TableCell>
                      <TableCell className="py-4 max-w-md">
                        <div className="flex flex-col space-y-1">
                          {log.newState && (
                            <div className="flex items-center gap-1.5 text-xs">
                              <span className="text-slate-400 font-medium">Status:</span>
                              {log.previousState && (
                                <>
                                  <span className="line-through text-slate-400">{log.previousState}</span>
                                  <span className="text-slate-300">→</span>
                                </>
                              )}
                              <span className="font-bold text-slate-700">{log.newState}</span>
                            </div>
                          )}
                          {log.comments && (
                            <span className="text-xs text-slate-500 line-clamp-2" title={log.comments}>
                              {log.comments}
                            </span>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
