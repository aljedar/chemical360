import { redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { getEmployeePortalData } from "@/app/actions/hr"
import { EmpPortalClient } from "./emp-portal-client"
import { BRAND } from "@/lib/brand"

export const metadata = {
  title: `${BRAND.erpName} Employee Self-Service Portal`,
  description: "Employee leave applications, document expiries, and balance tracker",
}

export default async function EmployeePortalPage() {
  const session: any = await getServerSession(authOptions)

  if (!session) {
    redirect("/emp/login")
  }

  const data = await getEmployeePortalData()

  if (!data.success || !data.employee || !data.balances) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-white p-8 rounded-3xl border border-slate-200 shadow-xl space-y-4">
          <h2 className="text-xl font-black text-rose-600">Access Restricted</h2>
          <p className="text-sm text-slate-600">
            {data.message || "No employee profile found for your account. Please contact HR."}
          </p>
          <a
            href="/emp/login"
            className="inline-block mt-4 px-6 py-2.5 rounded-xl bg-[#17686F] text-white font-bold text-xs uppercase tracking-wider"
          >
            Back to Login
          </a>
        </div>
      </div>
    )
  }

  return (
    <EmpPortalClient
      initialData={{
        employee: data.employee,
        balances: data.balances,
        leaveRequests: data.leaveRequests || [],
      }}
    />
  )
}
