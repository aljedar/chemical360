import { redirect } from "next/navigation"

export default function EmployeeIdRedirectPage({ params }: { params: { id: string } }) {
  redirect(`/dashboard/hr/${params.id}`)
}
