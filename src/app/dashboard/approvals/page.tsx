import { Metadata } from "next"
import { prisma } from "@/lib/prisma"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export const metadata: Metadata = {
  title: "Approval Inbox | CHEMICAL 360",
  description: "Unified inbox for pending approvals",
}

export default async function ApprovalsPage() {
  const requests = await prisma.approvalRequest.findMany({
    orderBy: { createdAt: "desc" },
  })

  return (
    <div className="flex-1 space-y-4 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Approval Inbox</h2>
      </div>
      <div className="rounded-md border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Type</TableHead>
              <TableHead>Reference ID</TableHead>
              <TableHead>Requested By</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {requests.map((req) => (
              <TableRow key={req.id}>
                <TableCell className="font-medium">{req.entityType}</TableCell>
                <TableCell className="font-mono text-gray-500">{req.entityId}</TableCell>
                <TableCell>{req.requestedBy}</TableCell>
                <TableCell>{new Date(req.createdAt).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Badge variant={req.status === "APPROVED" ? "success" : req.status === "REJECTED" ? "destructive" : "secondary"}>
                    {req.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {req.status === "PENDING" && (
                    <Button variant="outline" size="sm" asChild>
                      <Link href={`/dashboard/quotations/${req.entityId}`}>View Doc</Link>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {requests.length === 0 && (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6 text-gray-500">
                  No pending approvals.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
