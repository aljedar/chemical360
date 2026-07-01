import EmployeeForm from "@/components/hr/employee-form"
import { getEmployeeById } from "@/app/actions/hr"
import { notFound } from "next/navigation"

export default async function EditEmployeePage({ params }: { params: { id: string } }) {
  const employee = await getEmployeeById(params.id)
  
  if (!employee) {
    notFound()
  }

  return (
    <div className="p-8 max-w-[1600px] mx-auto min-h-screen">
      <EmployeeForm initialData={employee} />
    </div>
  )
}
