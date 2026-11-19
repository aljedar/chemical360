import { Suspense } from "react"
import { redirect } from "next/navigation"
import { StatCards } from "@/components/dashboard/stat-cards"
import { RecentActivity } from "@/components/dashboard/recent-activity"
import { Skeleton } from "@/components/ui/skeleton"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"


function StatCardsSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {[...Array(4)].map((_, i) => (
        <Card key={i} className="rounded-3xl border-indigo-50/50 bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <Skeleton className="h-4 w-[100px] bg-indigo-50/50" />
            <Skeleton className="h-10 w-10 bg-indigo-50/50 rounded-xl" />
          </CardHeader>
          <CardContent className="pt-2">
            <Skeleton className="h-12 w-[80px] bg-indigo-50/50" />
            <Skeleton className="h-3 w-full mt-6 bg-indigo-50/50 rounded-full" />
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

function RecentActivitySkeleton() {
  return (
    <Card className="col-span-4 rounded-3xl border-indigo-50/50 bg-white shadow-xl shadow-indigo-100/20">
      <CardHeader className="px-10 py-8 border-b border-indigo-50/30">
        <Skeleton className="h-7 w-[200px] bg-indigo-50/50" />
        <Skeleton className="h-4 w-[300px] mt-3 bg-indigo-50/50" />
      </CardHeader>
      <CardContent className="p-0">
        <div className="space-y-0 divide-y divide-indigo-50/30">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center justify-between p-10">
              <div className="flex items-center gap-6 w-full">
                <Skeleton className="h-12 w-12 bg-indigo-50/50 rounded-xl" />
                <div className="space-y-3">
                   <Skeleton className="h-4 w-[100px] bg-indigo-50/50" />
                   <Skeleton className="h-5 w-[350px] bg-indigo-50/50" />
                </div>
              </div>
              <Skeleton className="h-10 w-[120px] bg-indigo-50/50 rounded-lg" />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default async function DashboardPage() {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role === "HR") {
    redirect("/dashboard/hr")
  }
  const firstName = session?.user?.name?.split(" ")[0] || "User"

  return (
    <div className="space-y-6 py-2">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
           <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]">Account Overview</span>
           <div className="h-px w-8 bg-slate-200" />
           <span className="text-[10px] font-bold text-slate-400">Welcome back, {firstName}</span>
        </div>
        <h1 className="text-4xl font-black tracking-tight text-[#1e1b4b] leading-none">
           Dashboard <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">Intelligence</span>
        </h1>
        <div className="flex items-center gap-3">
           <div className="h-1 w-8 bg-gradient-to-r from-[#17686F] to-[#008F72] rounded-full" />
           <p className="text-[#17686F]/70 text-[10px] font-black uppercase tracking-[0.2em] leading-none">
             Operational Insights & Real-time Analytics
           </p>
        </div>
      </div>
      
      <Suspense fallback={<StatCardsSkeleton />}>
        <StatCards />
      </Suspense>
 
      <div className="grid gap-10 grid-cols-1 lg:grid-cols-1">
        <div className="col-span-1">
          <Suspense fallback={<RecentActivitySkeleton />}>
             <RecentActivity />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
